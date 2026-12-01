import { useEffect, useState } from 'react'
import { KONTO_OPTIONS, fmt, parseBetrag } from './format'

/** Betragsfeld: zeigt österreichisches Zahlenformat, speichert eine Zahl. */
export function BetragInput({
  value,
  onChange,
  disabled,
  placeholder = '0,00',
  suffix,
}: {
  value: number
  onChange: (n: number) => void
  disabled?: boolean
  placeholder?: string
  suffix?: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  useEffect(() => {
    setDraft(null)
  }, [value])
  return (
    <span className="betrag">
      <input
        inputMode="decimal"
        disabled={disabled}
        placeholder={placeholder}
        value={draft ?? (value ? fmt(value) : '')}
        onFocus={(e) => (setDraft(value ? String(value).replace('.', ',') : ''), requestAnimationFrame(() => e.target.select()))}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null) onChange(parseBetrag(draft))
          setDraft(null)
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      {suffix && <span className="suffix">{suffix}</span>}
    </span>
  )
}

/** Gemeinsame Vorschlagsliste aller Konten (einmal pro Seite). */
export function KontenDatalist() {
  return (
    <datalist id="konten">
      {KONTO_OPTIONS.map((k) => (
        <option key={k} value={k} />
      ))}
    </datalist>
  )
}

export function KontoInput({ value, onChange, disabled }: { value: string; onChange: (s: string) => void; disabled?: boolean }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => {
    setDraft(value)
  }, [value])
  return (
    <input
      className="konto"
      list="konten"
      title={draft}
      disabled={disabled}
      placeholder="Konto, z. B. 2800 Bank"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onChange(draft)}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  )
}
