// src/components/landing/LandingCardForm.tsx
// FRENTE 3: campos do cartão de crédito do checkout da landing (parcelamento até 12x).
// Mantido fora de LandingCheckoutSection.tsx para não estourar o tamanho de leitura única.

import { Input } from '@/components/ui/input'
import { formatBRL } from '@/lib/utils'

export interface CardFormData {
  card_holder_name: string
  card_number: string
  card_expiry: string // MM/AA (convertido para mês/ano de 4 dígitos no payload)
  card_ccv: string
  postal_code: string
  address_number: string
  phone: string
}

export const EMPTY_CARD_DATA: CardFormData = {
  card_holder_name: '',
  card_number: '',
  card_expiry: '',
  card_ccv: '',
  postal_code: '',
  address_number: '',
  phone: '',
}

const onlyDigits = (v: string) => v.replace(/\D/g, '')

/** "12/28" → { month: "12", year: "2028" } (ou null quando incompleto). */
export function parseCardExpiry(value: string): { month: string; year: string } | null {
  const digits = onlyDigits(value)
  if (digits.length !== 4) return null
  const month = digits.slice(0, 2)
  const year = '20' + digits.slice(2)
  return { month, year }
}

/** Validação PT-BR do formulário de cartão. Retorna a mensagem de erro ou null. */
export function validateCardFields(d: CardFormData): string | null {
  const holder = d.card_holder_name.trim()
  if (holder.length < 3 || !holder.includes(' ')) {
    return 'Informe o nome completo do titular do cartão (como impresso).'
  }
  const numberDigits = onlyDigits(d.card_number)
  if (numberDigits.length < 13 || numberDigits.length > 19) {
    return 'Número do cartão inválido (verifique os dígitos).'
  }
  const expiry = parseCardExpiry(d.card_expiry)
  if (!expiry) {
    return 'Validade incompleta — use o formato MM/AA.'
  }
  const monthNum = parseInt(expiry.month, 10)
  const yearNum = parseInt(expiry.year, 10)
  const now = new Date()
  const nowYY = now.getFullYear() % 100
  if (monthNum < 1 || monthNum > 12) {
    return 'Mês de validade inválido (01 a 12).'
  }
  if (yearNum < nowYY || (yearNum === nowYY && monthNum < now.getMonth() + 1)) {
    return 'Cartão vencido — informe uma validade futura.'
  }
  if (onlyDigits(d.card_ccv).length < 3) {
    return 'CVV inválido (3 ou 4 dígitos, no verso do cartão).'
  }
  if (onlyDigits(d.postal_code).length !== 8) {
    return 'CEP do endereço de cobrança deve ter 8 dígitos.'
  }
  if (!d.address_number.trim()) {
    return 'Informe o número do endereço de cobrança.'
  }
  const phoneDigits = onlyDigits(d.phone)
  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    return 'Telefone inválido — use DDD + número (10 ou 11 dígitos).'
  }
  return null
}

function formatCardNumber(value: string): string {
  return onlyDigits(value)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
    .trim()
}

function formatExpiry(value: string): string {
  const digits = onlyDigits(value).slice(0, 4)
  if (digits.length <= 2) return digits
  return digits.slice(0, 2) + '/' + digits.slice(2)
}

function formatPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

function formatCep(value: string): string {
  const d = onlyDigits(value).slice(0, 8)
  if (d.length <= 5) return d
  return d.slice(0, 5) + '-' + d.slice(5)
}

interface Props {
  data: CardFormData
  onChange: (data: CardFormData) => void
  installments: number
  onInstallmentsChange: (n: number) => void
  finalPrice: number
  accentColor: string
}

export function LandingCardForm({
  data,
  onChange,
  installments,
  onInstallmentsChange,
  finalPrice,
  accentColor,
}: Props) {
  const set = (patch: Partial<CardFormData>) => onChange({ ...data, ...patch })

  const inputClass = 'rounded-xl text-xs py-5 border-violet-200'

  return (
    <div className="space-y-3 border-2 border-violet-100 rounded-2xl p-4 bg-violet-50/40">
      <p className="text-xs font-black text-violet-950">Dados do cartão de crédito</p>

      <div>
        <label htmlFor="lp-card-titular" className="block text-xs font-bold text-violet-950 mb-1">
          Titular do cartão *
        </label>
        <Input
          id="lp-card-titular"
          type="text"
          autoComplete="cc-name"
          required
          value={data.card_holder_name}
          onChange={(e) => set({ card_holder_name: e.target.value })}
          placeholder="Como está impresso no cartão"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="lp-card-numero" className="block text-xs font-bold text-violet-950 mb-1">
          Número do cartão *
        </label>
        <Input
          id="lp-card-numero"
          type="text"
          inputMode="numeric"
          autoComplete="cc-number"
          required
          value={data.card_number}
          onChange={(e) => set({ card_number: formatCardNumber(e.target.value) })}
          placeholder="0000 0000 0000 0000"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="lp-card-validade"
            className="block text-xs font-bold text-violet-950 mb-1"
          >
            Validade *
          </label>
          <Input
            id="lp-card-validade"
            type="text"
            inputMode="numeric"
            autoComplete="cc-exp"
            required
            maxLength={5}
            value={data.card_expiry}
            onChange={(e) => set({ card_expiry: formatExpiry(e.target.value) })}
            placeholder="MM/AA"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="lp-card-cvv" className="block text-xs font-bold text-violet-950 mb-1">
            CVV *
          </label>
          <Input
            id="lp-card-cvv"
            type="text"
            inputMode="numeric"
            autoComplete="cc-csc"
            required
            maxLength={4}
            value={data.card_ccv}
            onChange={(e) => set({ card_ccv: onlyDigits(e.target.value).slice(0, 4) })}
            placeholder="123"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="lp-card-cep" className="block text-xs font-bold text-violet-950 mb-1">
            CEP de cobrança *
          </label>
          <Input
            id="lp-card-cep"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            required
            maxLength={9}
            value={data.postal_code}
            onChange={(e) => set({ postal_code: formatCep(e.target.value) })}
            placeholder="00000-000"
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="lp-card-endereco-num"
            className="block text-xs font-bold text-violet-950 mb-1"
          >
            Nº do endereço *
          </label>
          <Input
            id="lp-card-endereco-num"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            value={data.address_number}
            onChange={(e) => set({ address_number: e.target.value })}
            placeholder="Ex: 277"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="lp-card-telefone" className="block text-xs font-bold text-violet-950 mb-1">
          Telefone do titular *
        </label>
        <Input
          id="lp-card-telefone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          required
          maxLength={16}
          value={data.phone}
          onChange={(e) => set({ phone: formatPhone(e.target.value) })}
          placeholder="(47) 99999-9999"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="lp-card-parcelas" className="block text-xs font-bold text-violet-950 mb-1">
          Parcelamento
        </label>
        <select
          id="lp-card-parcelas"
          value={installments}
          onChange={(e) => onInstallmentsChange(parseInt(e.target.value, 10) || 1)}
          className="w-full rounded-xl border-2 border-violet-200 bg-white px-3 py-3 text-xs font-bold text-violet-950 focus-visible:outline-none focus-visible:ring-2"
          style={{ outlineColor: accentColor }}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1
                ? `À vista (1x) — ${formatBRL(finalPrice)}`
                : `${n}x de ${formatBRL(finalPrice / n)} — total ${formatBRL(finalPrice)}`}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
