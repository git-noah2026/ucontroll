/**
 * Kleine Tabellenkalkulation im Stil von Excel (deutsche Schreibweise):
 * =SUMME(B2:B5), =WENN(B3>6;0,5;1), =RUNDEN(B2*20%;2), $B$4 usw.
 */

export class CellError {
  code: string
  constructor(code: string) {
    this.code = code
  }
  toString() {
    return this.code
  }
}
export type Val = number | string | boolean | CellError | null

/* ---------------- Adressen ---------------- */

export function colName(c: number): string {
  let s = ''
  let n = c + 1
  while (n > 0) {
    const m = (n - 1) % 26
    s = String.fromCharCode(65 + m) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}
export function colIndex(name: string): number {
  let n = 0
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}
export const cellKey = (r: number, c: number) => `${colName(c)}${r + 1}`
export function parseKey(k: string): { r: number; c: number } | null {
  const m = /^\$?([A-Z]{1,2})\$?(\d+)$/.exec(k.toUpperCase())
  return m ? { r: Number(m[2]) - 1, c: colIndex(m[1]) } : null
}

/* ---------------- Eingaben ohne „=“ ---------------- */

/** Liest „1.200,50“, „20 %“, „€ 12,5“, „WAHR“ … als Wert. */
export function parseLiteral(raw: string): Val {
  const s = raw.trim()
  if (!s) return null
  const up = s.toUpperCase()
  if (up === 'WAHR' || up === 'TRUE') return true
  if (up === 'FALSCH' || up === 'FALSE') return false
  const m = /^(€\s*)?([-+]?)(\d{1,3}(?:\.\d{3})+|\d+)?(?:([.,])(\d+))?\s*(%|€)?$/.exec(s)
  if (m && (m[3] || m[5])) {
    let int = (m[3] ?? '0').replace(/\./g, '')
    // „1.5“ ohne Tausenderpunkt-Muster = Dezimalpunkt
    if (m[4] === '.' && m[3] && !m[3].includes('.') && m[5]) int = m[3]
    let n = Number(`${int}.${m[5] ?? '0'}`)
    if (m[2] === '-') n = -n
    if (m[6] === '%') n /= 100
    return n
  }
  return s
}

/* ---------------- Tokenizer & Parser ---------------- */

type Tok =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'ref'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (ch === '"') {
      let j = i + 1
      let v = ''
      while (j < src.length) {
        if (src[j] === '"' && src[j + 1] === '"') (v += '"'), (j += 2)
        else if (src[j] === '"') break
        else v += src[j++]
      }
      out.push({ t: 'str', v })
      i = j + 1
      continue
    }
    const num = /^\d+(?:[.,]\d+)?/.exec(src.slice(i))
    if (num) {
      out.push({ t: 'num', v: Number(num[0].replace(',', '.')) })
      i += num[0].length
      continue
    }
    const ref = /^\$?[A-Za-z]{1,2}\$?\d+(?![A-Za-z0-9_(])/.exec(src.slice(i))
    if (ref) {
      out.push({ t: 'ref', v: ref[0].toUpperCase() })
      i += ref[0].length
      continue
    }
    const id = /^[A-Za-zÄÖÜäöüß_][A-Za-zÄÖÜäöüß_0-9.]*/.exec(src.slice(i))
    if (id) {
      out.push({ t: 'id', v: id[0].toUpperCase() })
      i += id[0].length
      continue
    }
    const two = src.slice(i, i + 2)
    if (['<=', '>=', '<>'].includes(two)) {
      out.push({ t: 'op', v: two })
      i += 2
      continue
    }
    if ('+-*/^&=<>();:%,'.includes(ch)) {
      out.push({ t: 'op', v: ch })
      i++
      continue
    }
    throw new CellError('#FEHLER!')
  }
  return out
}

export type Ast =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'bool'; v: boolean }
  | { k: 'ref'; r: number; c: number }
  | { k: 'range'; r1: number; c1: number; r2: number; c2: number }
  | { k: 'fn'; name: string; args: Ast[] }
  | { k: 'bin'; op: string; a: Ast; b: Ast }
  | { k: 'neg'; a: Ast }
  | { k: 'pct'; a: Ast }

function parse(src: string): Ast {
  const toks = tokenize(src)
  let p = 0
  const peek = () => toks[p]
  const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v
  const expect = (v: string) => {
    if (!isOp(v)) throw new CellError('#FEHLER!')
    p++
  }

  const cmp = (): Ast => {
    let a = concat()
    while (peek()?.t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(String(peek()!.v))) {
      const op = String(toks[p++].v)
      a = { k: 'bin', op, a, b: concat() }
    }
    return a
  }
  const concat = (): Ast => {
    let a = add()
    while (isOp('&')) (p++, (a = { k: 'bin', op: '&', a, b: add() }))
    return a
  }
  const add = (): Ast => {
    let a = mul()
    while (isOp('+') || isOp('-')) {
      const op = String(toks[p++].v)
      a = { k: 'bin', op, a, b: mul() }
    }
    return a
  }
  const mul = (): Ast => {
    let a = pow()
    while (isOp('*') || isOp('/')) {
      const op = String(toks[p++].v)
      a = { k: 'bin', op, a, b: pow() }
    }
    return a
  }
  const pow = (): Ast => {
    let a = unary()
    while (isOp('^')) (p++, (a = { k: 'bin', op: '^', a, b: unary() }))
    return a
  }
  const unary = (): Ast => {
    if (isOp('-')) return p++, { k: 'neg', a: unary() }
    if (isOp('+')) return p++, unary()
    return postfix()
  }
  const postfix = (): Ast => {
    let a = primary()
    while (isOp('%')) (p++, (a = { k: 'pct', a }))
    return a
  }
  const primary = (): Ast => {
    const t = toks[p++]
    if (!t) throw new CellError('#FEHLER!')
    if (t.t === 'num') return { k: 'num', v: t.v }
    if (t.t === 'str') return { k: 'str', v: t.v }
    if (t.t === 'ref') {
      const a = parseKey(t.v)!
      if (isOp(':')) {
        p++
        const t2 = toks[p++]
        if (t2?.t !== 'ref') throw new CellError('#FEHLER!')
        const b = parseKey(t2.v)!
        return { k: 'range', r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) }
      }
      return { k: 'ref', r: a.r, c: a.c }
    }
    if (t.t === 'id') {
      if (isOp('(')) {
        p++
        const args: Ast[] = []
        if (!isOp(')')) {
          for (;;) {
            // leeres Argument, z. B. RUNDEN(A1;)
            if (isOp(';') || isOp(',') || isOp(')')) args.push({ k: 'num', v: 0 })
            else args.push(cmp())
            if (isOp(';') || isOp(',')) {
              p++
              continue
            }
            break
          }
        }
        expect(')')
        return { k: 'fn', name: t.v, args }
      }
      if (t.v === 'WAHR' || t.v === 'TRUE') return { k: 'bool', v: true }
      if (t.v === 'FALSCH' || t.v === 'FALSE') return { k: 'bool', v: false }
      throw new CellError('#NAME?')
    }
    if (t.t === 'op' && t.v === '(') {
      const e = cmp()
      expect(')')
      return e
    }
    throw new CellError('#FEHLER!')
  }

  const ast = cmp()
  if (p < toks.length) throw new CellError('#FEHLER!')
  return ast
}

const astCache = new Map<string, Ast | CellError>()
function parseCached(src: string): Ast | CellError {
  let a = astCache.get(src)
  if (!a) {
    try {
      a = parse(src)
    } catch (e) {
      a = e instanceof CellError ? e : new CellError('#FEHLER!')
    }
    if (astCache.size > 5000) astCache.clear()
    astCache.set(src, a)
  }
  return a
}

/* ---------------- Auswertung ---------------- */

function num(v: Val): number {
  if (v instanceof CellError) throw v
  if (typeof v === 'number') return v
  if (typeof v === 'boolean') return v ? 1 : 0
  if (v === null || v === '') return 0
  const n = parseLiteral(v)
  if (typeof n === 'number') return n
  throw new CellError('#WERT!')
}
function bool(v: Val): boolean {
  if (v instanceof CellError) throw v
  if (typeof v === 'string') {
    const u = v.toUpperCase()
    if (u === 'WAHR' || u === 'TRUE') return true
    if (u === 'FALSCH' || u === 'FALSE') return false
    throw new CellError('#WERT!')
  }
  return !!v
}
function str(v: Val): string {
  if (v instanceof CellError) throw v
  if (v === null) return ''
  if (typeof v === 'boolean') return v ? 'WAHR' : 'FALSCH'
  if (typeof v === 'number') return String(Math.round(v * 1e10) / 1e10).replace('.', ',')
  return v
}
const round = (x: number, d: number, mode: 'n' | 'up' | 'down' = 'n') => {
  const f = 10 ** d
  const y = x * f
  const r = mode === 'n' ? Math.sign(y) * Math.round(Math.abs(y) + 1e-9) : mode === 'up' ? Math.sign(y) * Math.ceil(Math.abs(y) - 1e-9) : Math.trunc(y)
  return r / f
}

/** Prüft ein Kriterium wie ">100", "<>0", "Miete" (für SUMMEWENN / ZÄHLENWENN). */
function matches(v: Val, crit: Val): boolean {
  if (typeof crit === 'string') {
    const m = /^(<=|>=|<>|<|>|=)?(.*)$/.exec(crit)!
    const op = m[1] ?? '='
    const rhs = parseLiteral(m[2])
    if (typeof rhs === 'number') {
      if (typeof v !== 'number') return op === '<>'
      return op === '=' ? v === rhs : op === '<>' ? v !== rhs : op === '<' ? v < rhs : op === '>' ? v > rhs : op === '<=' ? v <= rhs : v >= rhs
    }
    const a = str(v).toLowerCase()
    const b = String(m[2]).toLowerCase()
    return op === '<>' ? a !== b : a === b
  }
  return v === crit
}

export class Engine {
  private cache = new Map<string, Val>()
  private visiting = new Set<string>()
  private cells: Record<string, string>
  constructor(cells: Record<string, string>) {
    this.cells = cells
  }

  /** Wert einer Zelle (berechnet). */
  value(r: number, c: number): Val {
    if (r < 0 || c < 0) return new CellError('#BEZUG!')
    const k = cellKey(r, c)
    if (this.cache.has(k)) return this.cache.get(k)!
    if (this.visiting.has(k)) return new CellError('#ZYKLUS!')
    const raw = this.cells[k] ?? ''
    let v: Val
    if (raw.startsWith('=')) {
      this.visiting.add(k)
      const ast = parseCached(raw.slice(1))
      try {
        // „= Einstandspreis“ in Kalkulationsschemata ist Beschriftung, keine Formel
        if (ast instanceof CellError && /^=\s+[A-Za-zÄÖÜäöü]/.test(raw)) v = raw
        else v = ast instanceof CellError ? ast : this.ev(ast)
        if (typeof v === 'object' && v !== null && 'range' in (v as object)) v = new CellError('#WERT!')
        if (typeof v === 'number' && !Number.isFinite(v)) v = new CellError('#ZAHL!')
      } catch (e) {
        v = e instanceof CellError ? e : new CellError('#FEHLER!')
      }
      this.visiting.delete(k)
    } else v = parseLiteral(raw)
    this.cache.set(k, v)
    return v
  }

  private ev(a: Ast): Val {
    switch (a.k) {
      case 'num':
        return a.v
      case 'str':
        return a.v
      case 'bool':
        return a.v
      case 'ref': {
        const v = this.value(a.r, a.c)
        if (v instanceof CellError) throw v
        return v
      }
      case 'range':
        throw new CellError('#WERT!')
      case 'neg':
        return -num(this.ev(a.a))
      case 'pct':
        return num(this.ev(a.a)) / 100
      case 'bin':
        return this.bin(a.op, this.ev(a.a), this.ev(a.b))
      case 'fn':
        return this.fn(a.name, a.args)
    }
  }

  private bin(op: string, x: Val, y: Val): Val {
    switch (op) {
      case '+':
        return num(x) + num(y)
      case '-':
        return num(x) - num(y)
      case '*':
        return num(x) * num(y)
      case '/': {
        const d = num(y)
        if (d === 0) throw new CellError('#DIV/0!')
        return num(x) / d
      }
      case '^':
        return num(x) ** num(y)
      case '&':
        return str(x) + str(y)
    }
    // Vergleich
    let c: number
    if (typeof x === 'string' || typeof y === 'string') c = str(x).toLowerCase().localeCompare(str(y).toLowerCase())
    else c = num(x) - num(y)
    if (Math.abs(c) < 1e-9) c = 0
    return op === '=' ? c === 0 : op === '<>' ? c !== 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0
  }

  private rangeVals(a: Ast): Val[][] {
    if (a.k === 'range') {
      const out: Val[][] = []
      for (let r = a.r1; r <= a.r2; r++) {
        const row: Val[] = []
        for (let c = a.c1; c <= a.c2; c++) row.push(this.value(r, c))
        out.push(row)
      }
      return out
    }
    if (a.k === 'ref') return [[this.value(a.r, a.c)]]
    return [[this.ev(a)]]
  }

  /** Alle Zahlen der Argumente (Bereiche: Text und Leere werden übersprungen). */
  private nums(args: Ast[]): number[] {
    const out: number[] = []
    for (const a of args) {
      if (a.k === 'range' || a.k === 'ref') {
        for (const row of this.rangeVals(a))
          for (const v of row) {
            if (v instanceof CellError) throw v
            if (typeof v === 'number') out.push(v)
          }
      } else out.push(num(this.ev(a)))
    }
    return out
  }

  private fn(name: string, args: Ast[]): Val {
    const arg = (i: number) => (args[i] ? this.ev(args[i]) : null)
    const n = (i: number, d?: number) => (args[i] ? num(this.ev(args[i])) : d !== undefined ? d : (() => { throw new CellError('#WERT!') })())
    switch (name) {
      case 'SUMME':
      case 'SUM':
        return this.nums(args).reduce((s, x) => s + x, 0)
      case 'MITTELWERT':
      case 'AVERAGE': {
        const xs = this.nums(args)
        if (!xs.length) throw new CellError('#DIV/0!')
        return xs.reduce((s, x) => s + x, 0) / xs.length
      }
      case 'MIN':
      case 'MAX': {
        const xs = this.nums(args)
        return xs.length ? (name === 'MIN' ? Math.min(...xs) : Math.max(...xs)) : 0
      }
      case 'ANZAHL':
      case 'COUNT':
        return this.nums(args).length
      case 'ANZAHL2':
      case 'COUNTA':
        return args.flatMap((a) => this.rangeVals(a).flat()).filter((v) => v !== null && v !== '').length
      case 'PRODUKT':
      case 'PRODUCT':
        return this.nums(args).reduce((s, x) => s * x, 1)
      case 'RUNDEN':
      case 'ROUND':
        return round(n(0), n(1, 0))
      case 'AUFRUNDEN':
      case 'ROUNDUP':
        return round(n(0), n(1, 0), 'up')
      case 'ABRUNDEN':
      case 'ROUNDDOWN':
        return round(n(0), n(1, 0), 'down')
      case 'GANZZAHL':
      case 'INT':
        return Math.floor(n(0))
      case 'ABS':
        return Math.abs(n(0))
      case 'WURZEL':
      case 'SQRT': {
        const x = n(0)
        if (x < 0) throw new CellError('#ZAHL!')
        return Math.sqrt(x)
      }
      case 'POTENZ':
      case 'POWER':
        return n(0) ** n(1)
      case 'REST':
      case 'MOD': {
        const d = n(1)
        if (d === 0) throw new CellError('#DIV/0!')
        return n(0) - d * Math.floor(n(0) / d)
      }
      case 'WENN':
      case 'IF':
        return bool(arg(0)) ? (args[1] ? this.ev(args[1]) : true) : args[2] ? this.ev(args[2]) : false
      case 'WENNFEHLER':
      case 'IFERROR':
        try {
          const v = this.ev(args[0])
          if (v instanceof CellError) throw v
          return v
        } catch (e) {
          if (e instanceof CellError) return arg(1)
          throw e
        }
      case 'UND':
      case 'AND':
        return args.every((a) => bool(this.ev(a)))
      case 'ODER':
      case 'OR':
        return args.some((a) => bool(this.ev(a)))
      case 'NICHT':
      case 'NOT':
        return !bool(arg(0))
      case 'SUMMEWENN':
      case 'SUMIF': {
        const test = this.rangeVals(args[0]).flat()
        const crit = arg(1)
        const sums = args[2] ? this.rangeVals(args[2]).flat() : test
        let s = 0
        test.forEach((v, i) => {
          if (matches(v, crit) && typeof sums[i] === 'number') s += sums[i] as number
        })
        return s
      }
      case 'ZÄHLENWENN':
      case 'ZAEHLENWENN':
      case 'COUNTIF': {
        const crit = arg(1)
        return this.rangeVals(args[0]).flat().filter((v) => matches(v, crit)).length
      }
      case 'SVERWEIS':
      case 'VLOOKUP': {
        const key = arg(0)
        const table = this.rangeVals(args[1])
        const col = n(2) - 1
        const approx = args[3] ? bool(arg(3)) : true
        if (col < 0 || col >= (table[0]?.length ?? 0)) throw new CellError('#BEZUG!')
        let hit = -1
        for (let i = 0; i < table.length; i++) {
          const v = table[i][0]
          if (approx && typeof key === 'number' && typeof v === 'number') {
            if (v <= key) hit = i
            else break
          } else if (str(v).toLowerCase() === str(key).toLowerCase()) {
            hit = i
            break
          }
        }
        if (hit < 0) throw new CellError('#NV')
        return table[hit][col]
      }
      case 'VERKETTEN':
      case 'CONCAT':
        return args.map((a) => str(this.ev(a))).join('')
      // Finanzmathematik (wie Excel: Zahlungen negativ = Auszahlung)
      case 'NBW':
      case 'NPV': {
        const i = n(0)
        return this.nums(args.slice(1)).reduce((s, x, t) => s + x / (1 + i) ** (t + 1), 0)
      }
      case 'BW':
      case 'PV': {
        const [i, per, pmt, fv, typ] = [n(0), n(1), n(2, 0), n(3, 0), n(4, 0)]
        if (i === 0) return -(fv + pmt * per)
        const q = (1 + i) ** per
        return -(fv + pmt * (1 + i * typ) * ((q - 1) / i)) / q
      }
      case 'ZW':
      case 'FV': {
        const [i, per, pmt, pv, typ] = [n(0), n(1), n(2, 0), n(3, 0), n(4, 0)]
        if (i === 0) return -(pv + pmt * per)
        const q = (1 + i) ** per
        return -(pv * q + pmt * (1 + i * typ) * ((q - 1) / i))
      }
      case 'RMZ':
      case 'PMT': {
        const [i, per, pv, fv, typ] = [n(0), n(1), n(2), n(3, 0), n(4, 0)]
        if (i === 0) return -(pv + fv) / per
        const q = (1 + i) ** per
        return -(pv * q + fv) / ((1 + i * typ) * ((q - 1) / i))
      }
      case 'PI':
        return Math.PI
    }
    throw new CellError('#NAME?')
  }
}

/** Alle unterstützten Funktionen – für die Hilfe im Rechenblatt. */
export const FUNKTIONEN: [string, string][] = [
  ['SUMME(B2:B8)', 'Summe eines Bereichs'],
  ['MITTELWERT, MIN, MAX, ANZAHL', 'Statistik über Bereiche'],
  ['RUNDEN(x;2)', 'kaufmännisch runden (AUFRUNDEN, ABRUNDEN)'],
  ['WENN(B4>6;0,5;1)', 'Bedingung (mit UND, ODER, NICHT)'],
  ['SUMMEWENN(A2:A9;">0";B2:B9)', 'Summe mit Bedingung (ZÄHLENWENN)'],
  ['SVERWEIS(B2;D2:F9;3)', 'Wert in Tabelle nachschlagen (z. B. Tarifstufen)'],
  ['NBW, BW, ZW, RMZ', 'Finanzmathematik wie in Excel'],
  ['WENNFEHLER(x;0)', 'Ersatzwert bei Fehlern'],
  ['$B$2', 'absoluter Bezug – bleibt beim Ausfüllen gleich'],
]

/* ---------------- Bezüge verschieben (Kopieren, Zeilen einfügen) ---------------- */

const REF_RE = /(?<![A-Za-z0-9_$.])(\$?)([A-Z]{1,2})(\$?)(\d+)(?![A-Za-z0-9_(])/g

/** Wendet `fn` auf jeden Zellbezug außerhalb von Textkonstanten an. */
function mapRefs(formula: string, fn: (r: number, c: number, absR: boolean, absC: boolean) => [number, number] | null): string {
  return formula
    .split('"')
    .map((seg, i) =>
      i % 2
        ? seg
        : seg.replace(REF_RE, (_m, dc: string, col: string, dr: string, row: string) => {
            const res = fn(Number(row) - 1, colIndex(col), !!dr, !!dc)
            if (!res || res[0] < 0 || res[1] < 0) return '#BEZUG!'
            return `${dc}${colName(res[1])}${dr}${res[0] + 1}`
          }),
    )
    .join('"')
}

/** Relative Bezüge um dr/dc verschieben (wie beim Kopieren in Excel). */
export function shiftFormula(raw: string, dr: number, dc: number): string {
  if (!raw.startsWith('=')) return raw
  return mapRefs(raw, (r, c, absR, absC) => [absR ? r : r + dr, absC ? c : c + dc])
}

/** Zeilen/Spalten einfügen (count > 0) oder löschen (count < 0) ab Index `at`. */
export function restructure(
  cells: Record<string, string>,
  axis: 'row' | 'col',
  at: number,
  count: number,
): Record<string, string> {
  const move = (i: number): number | null => {
    if (count > 0) return i >= at ? i + count : i
    const del = -count
    if (i >= at && i < at + del) return null
    return i >= at + del ? i - del : i
  }
  const fixFormula = (raw: string) => {
    if (!raw.startsWith('=')) return raw
    // Bereiche zuerst behandeln (Enden schrumpfen statt #BEZUG!) und vor dem
    // zweiten Durchlauf durch Platzhalter schützen.
    const saved: string[] = []
    const ranged = raw
      .split('"')
      .map((seg, si) =>
        si % 2
          ? seg
          : seg.replace(/(\$?[A-Z]{1,2}\$?\d+):(\$?[A-Z]{1,2}\$?\d+)/g, (_m, a: string, b: string) => {
              const pa = parseKey(a)!
              const pb = parseKey(b)!
              let na = move(axis === 'row' ? pa.r : pa.c)
              let nb = move(axis === 'row' ? pb.r : pb.c)
              if (na === null) na = at
              if (nb === null) nb = at - 1
              let out = '#BEZUG!'
              if (nb >= na) {
                const set = (k: string, v: number) => {
                  const p = /^(\$?)([A-Z]{1,2})(\$?)(\d+)$/.exec(k)!
                  return axis === 'row' ? `${p[1]}${p[2]}${p[3]}${v + 1}` : `${p[1]}${colName(v)}${p[3]}${p[4]}`
                }
                out = `${set(a, na)}:${set(b, nb)}`
              }
              saved.push(out)
              return `\u0001${saved.length - 1}\u0002`
            }),
      )
      .join('"')
    return mapRefs(ranged, (r, c) => {
      const ni = move(axis === 'row' ? r : c)
      if (ni === null) return null
      return axis === 'row' ? [ni, c] : [r, ni]
    }).replace(/\u0001(\d+)\u0002/g, (_m, i: string) => saved[Number(i)])
  }
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(cells)) {
    const p = parseKey(k)!
    const i = axis === 'row' ? p.r : p.c
    const ni = move(i)
    if (ni === null) continue
    const nk = axis === 'row' ? cellKey(ni, p.c) : cellKey(p.r, ni)
    out[nk] = fixFormula(v)
  }
  return out
}

/** Schlüssel einer beliebigen Map (z. B. Formate) mitverschieben. */
export function restructureKeys<T>(map: Record<string, T>, axis: 'row' | 'col', at: number, count: number): Record<string, T> {
  const out: Record<string, T> = {}
  for (const [k, v] of Object.entries(map)) {
    const p = parseKey(k)
    if (!p) continue
    const i = axis === 'row' ? p.r : p.c
    let ni: number | null = i
    if (count > 0) ni = i >= at ? i + count : i
    else if (i >= at && i < at - count) ni = null
    else if (i >= at - count) ni = i + count
    if (ni === null) continue
    out[axis === 'row' ? cellKey(ni, p.c) : cellKey(p.r, ni)] = v
  }
  return out
}
