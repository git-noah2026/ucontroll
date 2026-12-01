import { CellError, type Val } from './engine'

export type NumFmt = 'auto' | 'eur' | 'num' | 'int' | 'pct' | 'text'

export interface CellFmt {
  /** fett */
  b?: boolean
  /** Zahlenformat */
  f?: NumFmt
  /** Eingabezelle (hervorgehoben) */
  in?: boolean
  /** Linie oben: Zwischensumme / doppelt: Endergebnis */
  line?: 'sum' | 'total'
  /** Ausrichtung */
  a?: 'l' | 'c' | 'r'
}

export interface SheetData {
  title: string
  rows: number
  cols: number
  widths: number[]
  cells: Record<string, string>
  fmt: Record<string, CellFmt>
}

const nf = (min: number, max: number) => new Intl.NumberFormat('de-AT', { minimumFractionDigits: min, maximumFractionDigits: max })
const F2 = nf(2, 2)
const F0 = nf(0, 0)
const FA = nf(0, 4)
const FP = nf(0, 2)

export function display(v: Val, raw: string, f: NumFmt | undefined): string {
  if (v instanceof CellError) return v.code
  if (v === null) return ''
  if (typeof v === 'boolean') return v ? 'WAHR' : 'FALSCH'
  if (typeof v === 'string') return v
  if (f === 'text') return raw
  const fmt = f && f !== 'auto' ? f : raw.trim().endsWith('%') ? 'pct' : 'auto'
  switch (fmt) {
    case 'eur':
      return `${F2.format(v)} €`
    case 'num':
      return F2.format(v)
    case 'int':
      return F0.format(v)
    case 'pct':
      return `${FP.format(v * 100)} %`
    default:
      return FA.format(Math.round(v * 1e6) / 1e6)
  }
}
