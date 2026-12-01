import kontenplan from '../data/kontenplan.json'

const eur = new Intl.NumberFormat('de-AT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fmt = (n: number) => eur.format(n || 0)

/** Akzeptiert „1.200,50“, „1200.5“ oder „1200“. */
export function parseBetrag(s: string): number {
  const t = s.trim().replace(/\s|€/g, '')
  if (!t) return 0
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  const n = Number(norm)
  return Number.isFinite(n) ? n : 0
}

export interface Konto {
  nummer: string
  bezeichnung: string
  klasse: number
  art: string
}

export const KONTEN = kontenplan as Konto[]
export const KONTO_OPTIONS = KONTEN.map((k) => `${k.nummer} ${k.bezeichnung}`)
