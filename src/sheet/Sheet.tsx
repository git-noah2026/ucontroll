import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { CellError, Engine, FUNKTIONEN, cellKey, colName, restructure, restructureKeys, shiftFormula } from './engine'
import { display, type CellFmt, type NumFmt, type SheetData } from './format'

/** Zwischenablage innerhalb der Seite, damit Formeln beim Einfügen mitwandern. */
let internalClip: { tsv: string; r: number; c: number } | null = null

const DEFAULT: SheetData = { title: '', rows: 6, cols: 4, widths: [180, 110, 110, 110], cells: {}, fmt: {} }
const MIN_W = 48

interface Edit {
  r: number
  c: number
  draft: string
  from: 'cell' | 'bar'
}

function SheetView({ node, updateAttributes, editor, deleteNode, selected }: NodeViewProps) {
  const data = { ...DEFAULT, ...(node.attrs as Partial<SheetData>) } as SheetData
  const { rows, cols, cells, fmt } = data
  const ro = !editor.isEditable
  const engine = useMemo(() => new Engine(cells), [cells])

  const [sel, setSel] = useState({ r: 0, c: 0 })
  const [anchor, setAnchor] = useState({ r: 0, c: 0 })
  const [edit, setEdit] = useState<Edit | null>(null)
  const [liveWidths, setLiveWidths] = useState<number[] | null>(null)
  const [help, setHelp] = useState(false)
  const [focused, setFocused] = useState(false)
  const keysRef = useRef<HTMLTextAreaElement>(null)
  const cellInput = useRef<HTMLInputElement>(null)
  const dragging = useRef(false)

  const widths = liveWidths ?? Array.from({ length: cols }, (_, i) => data.widths[i] ?? 110)
  const raw = (r: number, c: number) => cells[cellKey(r, c)] ?? ''
  const fmtOf = (r: number, c: number): CellFmt => fmt[cellKey(r, c)] ?? {}
  const box = {
    r1: Math.min(sel.r, anchor.r),
    r2: Math.max(sel.r, anchor.r),
    c1: Math.min(sel.c, anchor.c),
    c2: Math.max(sel.c, anchor.c),
  }
  const boxKeys = () => {
    const ks: string[] = []
    for (let r = box.r1; r <= box.r2; r++) for (let c = box.c1; c <= box.c2; c++) ks.push(cellKey(r, c))
    return ks
  }

  useEffect(() => {
    const el = cellInput.current
    if (edit?.from === 'cell' && el) {
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }
  }, [edit?.from, edit?.r, edit?.c])

  // Auswahl gültig halten, wenn Zeilen/Spalten wegfallen
  useEffect(() => {
    if (sel.r >= rows || sel.c >= cols) {
      const s = { r: Math.min(sel.r, rows - 1), c: Math.min(sel.c, cols - 1) }
      setSel(s)
      setAnchor(s)
    }
  }, [rows, cols, sel.r, sel.c])

  const focusGrid = () => keysRef.current?.focus({ preventScroll: true })

  /** Texteingabe (Tastatur, Smartphone, Diktat) startet bzw. ergänzt die Bearbeitung – wie in Excel. */
  const onKeysInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const v = e.currentTarget.value
    e.currentTarget.value = ''
    if (ro || !v) return
    if (edit) setEdit({ ...edit, draft: edit.draft + v })
    else setEdit({ r: sel.r, c: sel.c, draft: v, from: 'cell' })
  }

  const setCells = (patch: Record<string, string>, extra: Partial<SheetData> = {}) => {
    const next = { ...cells }
    for (const [k, v] of Object.entries(patch)) {
      if (v === '') delete next[k]
      else next[k] = v
    }
    updateAttributes({ cells: next, ...extra })
  }

  const setFormat = (fn: (f: CellFmt) => CellFmt) => {
    const next = { ...fmt }
    for (const k of boxKeys()) {
      const f = fn({ ...(next[k] ?? {}) })
      const clean = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== false && v !== 'auto'))
      if (Object.keys(clean).length) next[k] = clean as CellFmt
      else delete next[k]
    }
    updateAttributes({ fmt: next })
  }

  const select = (r: number, c: number, extend = false) => {
    const s = { r: Math.max(0, Math.min(rows - 1, r)), c: Math.max(0, Math.min(cols - 1, c)) }
    setSel(s)
    if (!extend) setAnchor(s)
  }

  const startEdit = (initial?: string) => {
    if (ro) return
    setEdit({ r: sel.r, c: sel.c, draft: initial ?? raw(sel.r, sel.c), from: 'cell' })
  }

  const commit = (dr = 0, dc = 0) => {
    if (!edit) return
    const k = cellKey(edit.r, edit.c)
    if (edit.draft !== (cells[k] ?? '')) setCells({ [k]: edit.draft })
    setEdit(null)
    if (dr || dc) select(edit.r + dr, edit.c + dc)
    focusGrid()
  }

  /** Erste Zelle des Bereichs nach unten bzw. rechts kopieren (Strg+D / Strg+R). */
  const fill = (dir: 'down' | 'right') => {
    const patch: Record<string, string> = {}
    for (let r = box.r1; r <= box.r2; r++)
      for (let c = box.c1; c <= box.c2; c++) {
        if (dir === 'down' && r === box.r1) continue
        if (dir === 'right' && c === box.c1) continue
        const src = dir === 'down' ? raw(box.r1, c) : raw(r, box.c1)
        patch[cellKey(r, c)] = dir === 'down' ? shiftFormula(src, r - box.r1, 0) : shiftFormula(src, 0, c - box.c1)
      }
    setCells(patch)
  }

  const structure = (axis: 'row' | 'col', op: 'add' | 'del') => {
    if (ro) return
    const at = axis === 'row' ? (op === 'add' ? sel.r + 1 : sel.r) : op === 'add' ? sel.c + 1 : sel.c
    const count = op === 'add' ? 1 : -1
    if (op === 'del' && (axis === 'row' ? rows : cols) <= 1) return
    const ws = [...widths]
    if (axis === 'col') {
      if (op === 'add') ws.splice(at, 0, 110)
      else ws.splice(at, 1)
    }
    updateAttributes({
      cells: restructure(cells, axis, at, count),
      fmt: restructureKeys(fmt, axis, at, count),
      rows: axis === 'row' ? rows + count : rows,
      cols: axis === 'col' ? cols + count : cols,
      widths: ws,
    })
    if (op === 'add') select(axis === 'row' ? at : sel.r, axis === 'col' ? at : sel.c)
  }

  const onGridKey = (e: React.KeyboardEvent) => {
    if (edit) return
    const mod = e.ctrlKey || e.metaKey
    const k = e.key.toLowerCase()
    if (mod && k === 'z') {
      e.preventDefault()
      if (e.shiftKey) editor.commands.redo()
      else editor.commands.undo()
      return
    }
    if (mod && k === 'y') return e.preventDefault(), void editor.commands.redo()
    if (mod && k === 'a') return e.preventDefault(), setAnchor({ r: 0, c: 0 }), setSel({ r: rows - 1, c: cols - 1 })
    if (ro) {
      if (e.key.startsWith('Arrow')) e.preventDefault()
    } else {
      if (mod && k === 'b') return e.preventDefault(), setFormat((f) => ({ ...f, b: !fmtOf(sel.r, sel.c).b }))
      if (mod && k === 'd') return e.preventDefault(), fill('down')
      if (mod && k === 'r') return e.preventDefault(), fill('right')
    }
    switch (e.key) {
      case 'ArrowUp':
        return e.preventDefault(), select(sel.r - 1, sel.c, e.shiftKey)
      case 'ArrowDown':
        return e.preventDefault(), select(sel.r + 1, sel.c, e.shiftKey)
      case 'ArrowLeft':
        return e.preventDefault(), select(sel.r, sel.c - 1, e.shiftKey)
      case 'ArrowRight':
        return e.preventDefault(), select(sel.r, sel.c + 1, e.shiftKey)
      case 'Tab':
        return e.preventDefault(), select(sel.r, sel.c + (e.shiftKey ? -1 : 1))
      case 'Enter':
      case 'F2':
        return e.preventDefault(), startEdit()
      case 'Delete':
      case 'Backspace':
        if (ro) return
        e.preventDefault()
        return setCells(Object.fromEntries(boxKeys().map((key) => [key, ''])))
      case 'Escape':
        return editor.commands.focus()
    }
    // Druckbare Zeichen landen im unsichtbaren Eingabefeld → onKeysInput
  }

  const tsv = () => {
    const lines: string[] = []
    for (let r = box.r1; r <= box.r2; r++) {
      const row: string[] = []
      for (let c = box.c1; c <= box.c2; c++) row.push(raw(r, c))
      lines.push(row.join('\t'))
    }
    return lines.join('\n')
  }
  const onCopy = (e: React.ClipboardEvent) => {
    if (edit) return
    e.preventDefault()
    const t = tsv()
    internalClip = { tsv: t, r: box.r1, c: box.c1 }
    e.clipboardData.setData('text/plain', t)
  }
  const onCut = (e: React.ClipboardEvent) => {
    if (edit || ro) return
    onCopy(e)
    setCells(Object.fromEntries(boxKeys().map((key) => [key, ''])))
  }
  const onPaste = (e: React.ClipboardEvent) => {
    if (edit || ro) return
    e.preventDefault()
    const text = e.clipboardData.getData('text/plain').replace(/\r/g, '').replace(/\n$/, '')
    if (!text) return
    const mine = internalClip && internalClip.tsv === text ? internalClip : null
    const grid = text.split('\n').map((l) => l.split('\t'))
    const patch: Record<string, string> = {}
    grid.forEach((row, i) =>
      row.forEach((v, j) => {
        const val = mine ? shiftFormula(v, sel.r - mine.r, sel.c - mine.c) : v.trim()
        patch[cellKey(sel.r + i, sel.c + j)] = val
      }),
    )
    const needRows = Math.max(rows, sel.r + grid.length)
    const needCols = Math.max(cols, sel.c + Math.max(...grid.map((g) => g.length)))
    setCells(patch, {
      rows: needRows,
      cols: needCols,
      widths: Array.from({ length: needCols }, (_, i) => widths[i] ?? 110),
    })
    setAnchor({ r: sel.r + grid.length - 1, c: sel.c + Math.max(...grid.map((g) => g.length)) - 1 })
  }

  /** In eine Formel klicken fügt den Zellbezug ein (wie in Excel). */
  const wantsRef = edit !== null && edit.draft.startsWith('=') && /[=+\-*/^(;:<>&]$/.test(edit.draft)

  const onCellDown = (e: React.MouseEvent, r: number, c: number) => {
    if (e.button !== 0) return
    if (wantsRef && edit) {
      e.preventDefault()
      setEdit({ ...edit, draft: edit.draft + cellKey(r, c) })
      return
    }
    if (edit) commit()
    dragging.current = true
    select(r, c, e.shiftKey)
    if (!edit) {
      e.preventDefault()
      focusGrid()
    }
  }

  useEffect(() => {
    const up = () => (dragging.current = false)
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [])

  const startResize = (e: React.MouseEvent, c: number) => {
    e.preventDefault()
    e.stopPropagation()
    const x0 = e.clientX
    const w0 = widths[c]
    let cur = [...widths]
    const mv = (ev: MouseEvent) => {
      cur = [...widths]
      cur[c] = Math.max(MIN_W, Math.round(w0 + ev.clientX - x0))
      setLiveWidths(cur)
    }
    const up = () => {
      window.removeEventListener('mousemove', mv)
      window.removeEventListener('mouseup', up)
      setLiveWidths(null)
      updateAttributes({ widths: cur })
    }
    window.addEventListener('mousemove', mv)
    window.addEventListener('mouseup', up)
  }

  const selFmt = fmtOf(sel.r, sel.c)
  const barValue = edit ? edit.draft : raw(sel.r, sel.c)
  const selVal = engine.value(sel.r, sel.c)

  return (
    <NodeViewWrapper className={`block-card sheet ${selected ? 'is-selected' : ''}`} contentEditable={false}>
      <div className="block-head">
        <span className="block-label">Rechenblatt</span>
        <input
          className="sheet-title"
          placeholder="Titel, z. B. Abschreibungsplan"
          disabled={ro}
          defaultValue={data.title}
          key={data.title}
          onBlur={(e) => e.target.value !== data.title && updateAttributes({ title: e.target.value })}
        />
        <button className={`icon-btn small ${help ? 'active' : ''}`} title="Formeln & Tastenkürzel" onClick={() => setHelp(!help)}>
          ?
        </button>
        {!ro && (
          <button className="icon-btn small" title="Rechenblatt löschen" onClick={() => confirm('Rechenblatt löschen?') && deleteNode()}>
            <Icon name="trash" size={14} />
          </button>
        )}
      </div>

      {help && (
        <div className="sheet-help">
          <p>
            Formeln beginnen mit <code>=</code>, Argumente trennst du mit <code>;</code> – genau wie im deutschen Excel. Beim Tippen einer Formel
            kannst du auf Zellen klicken, um den Bezug einzufügen.
          </p>
          <ul>
            {FUNKTIONEN.map(([f, d]) => (
              <li key={f}>
                <code>{f}</code> {d}
              </li>
            ))}
          </ul>
          <p className="muted">
            Strg+D nach unten ausfüllen · Strg+R nach rechts · Strg+B fett · Entf löscht · Kopieren & Einfügen funktioniert auch mit Excel.
          </p>
        </div>
      )}

      <div className="sheet-bar">
        <span className="sheet-name">{box.r1 === box.r2 && box.c1 === box.c2 ? cellKey(sel.r, sel.c) : `${cellKey(box.r1, box.c1)}:${cellKey(box.r2, box.c2)}`}</span>
        <span className="fx">fx</span>
        <input
          className="sheet-formula"
          value={barValue}
          disabled={ro}
          spellCheck={false}
          placeholder={selVal instanceof CellError ? selVal.code : ''}
          onFocus={() => !edit && setEdit({ r: sel.r, c: sel.c, draft: raw(sel.r, sel.c), from: 'bar' })}
          onChange={(e) => setEdit({ r: edit?.r ?? sel.r, c: edit?.c ?? sel.c, draft: e.target.value, from: 'bar' })}
          onBlur={() => edit?.from === 'bar' && commit()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.preventDefault(), commit(1, 0))
            if (e.key === 'Escape') (setEdit(null), focusGrid())
          }}
        />
      </div>

      {!ro && (
        <div className="sheet-tools" onMouseDown={(e) => e.target instanceof HTMLButtonElement && e.preventDefault()}>
          <button className={`tb ${selFmt.b ? 'active' : ''}`} title="Fett (Strg+B)" onClick={() => setFormat((f) => ({ ...f, b: !selFmt.b }))}>
            <Icon name="bold" size={14} />
          </button>
          <select
            className="tb-select"
            title="Zahlenformat"
            value={selFmt.f ?? 'auto'}
            onChange={(e) => setFormat((f) => ({ ...f, f: e.target.value as NumFmt }))}
          >
            <option value="auto">Standard</option>
            <option value="eur">Euro (1.234,50 €)</option>
            <option value="num">Zahl (1.234,50)</option>
            <option value="int">Ganzzahl (1.235)</option>
            <option value="pct">Prozent (20 %)</option>
            <option value="text">Text</option>
          </select>
          <button className={`tb with-text ${selFmt.in ? 'active' : ''}`} title="Als Eingabefeld markieren" onClick={() => setFormat((f) => ({ ...f, in: !selFmt.in }))}>
            Eingabe
          </button>
          <button
            className={`tb with-text ${selFmt.line === 'sum' ? 'active' : ''}`}
            title="Summenstrich oben"
            onClick={() => setFormat((f) => ({ ...f, line: selFmt.line === 'sum' ? undefined : 'sum' }))}
          >
            Summe
          </button>
          <button
            className={`tb with-text ${selFmt.line === 'total' ? 'active' : ''}`}
            title="Doppelt unterstrichenes Ergebnis"
            onClick={() => setFormat((f) => ({ ...f, line: selFmt.line === 'total' ? undefined : 'total' }))}
          >
            Ergebnis
          </button>
          <span className="tb-sep" />
          <button className="tb with-text" title="Zeile unterhalb einfügen" onClick={() => structure('row', 'add')}>
            + Zeile
          </button>
          <button className="tb with-text" title="Markierte Zeile löschen" onClick={() => structure('row', 'del')}>
            − Zeile
          </button>
          <button className="tb with-text" title="Spalte rechts einfügen" onClick={() => structure('col', 'add')}>
            + Spalte
          </button>
          <button className="tb with-text" title="Markierte Spalte löschen" onClick={() => structure('col', 'del')}>
            − Spalte
          </button>
          <button className="tb with-text" title="Nach unten ausfüllen (Strg+D)" onClick={() => fill('down')}>
            ↓ Ausfüllen
          </button>
        </div>
      )}

      <div
        className={`sheet-grid ${focused ? 'focused' : ''}`}
        role="grid"
        aria-label={data.title || 'Rechenblatt'}
        onCopy={onCopy}
        onCut={onCut}
        onPaste={onPaste}
        onFocus={() => setFocused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as HTMLElement | null) && setFocused(false)}
      >
        <textarea
          ref={keysRef}
          className="sheet-keys"
          aria-label={`Zelle ${cellKey(sel.r, sel.c)}: ${display(selVal, raw(sel.r, sel.c), selFmt.f)}`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onKeyDown={onGridKey}
          onInput={onKeysInput}
        />
        <table style={{ width: widths.reduce((s, w) => s + w, 36) }}>
          <colgroup>
            <col style={{ width: 36 }} />
            {widths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="corner" />
              {widths.map((_, c) => (
                <th key={c} className={c >= box.c1 && c <= box.c2 ? 'hl' : ''}>
                  {colName(c)}
                  {!ro && <span className="resizer" onMouseDown={(e) => startResize(e, c)} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={r}>
                <th className={r >= box.r1 && r <= box.r2 ? 'hl' : ''}>{r + 1}</th>
                {Array.from({ length: cols }, (_, c) => {
                  const k = cellKey(r, c)
                  const f = fmt[k] ?? {}
                  const rawV = cells[k] ?? ''
                  const isEdit = edit?.from === 'cell' && edit.r === r && edit.c === c
                  const v = engine.value(r, c)
                  const shown = edit && edit.r === r && edit.c === c ? edit.draft : display(v, rawV, f.f)
                  const isNum = typeof v === 'number' && f.f !== 'text'
                  // Text darf wie in Excel in leere Nachbarzellen hineinragen
                  const spill = typeof v === 'string' && !f.a && c + 1 < cols && !cells[cellKey(r, c + 1)]
                  const cls = [
                    spill ? 'spill' : '',
                    r === sel.r && c === sel.c ? 'cur' : '',
                    r >= box.r1 && r <= box.r2 && c >= box.c1 && c <= box.c2 ? 'inbox' : '',
                    f.b ? 'b' : '',
                    f.in ? 'in' : '',
                    f.line ? `line-${f.line}` : '',
                    v instanceof CellError ? 'err' : '',
                    rawV.startsWith('=') ? 'formula' : '',
                    `al-${f.a ?? (isNum ? 'r' : 'l')}`,
                  ].join(' ')
                  return (
                    <td
                      key={c}
                      className={cls}
                      title={rawV.startsWith('=') ? rawV : undefined}
                      onMouseDown={(e) => onCellDown(e, r, c)}
                      onMouseEnter={() => dragging.current && !edit && select(r, c, true)}
                      onDoubleClick={() => (select(r, c), setEdit({ r, c, draft: raw(r, c), from: 'cell' }))}
                    >
                      {isEdit ? (
                        <input
                          ref={cellInput}
                          className="cell-input"
                          value={edit.draft}
                          spellCheck={false}
                          onChange={(e) => setEdit({ ...edit, draft: e.target.value })}
                          onBlur={() => commit()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.preventDefault(), commit(1, 0))
                            else if (e.key === 'Tab') (e.preventDefault(), commit(0, e.shiftKey ? -1 : 1))
                            else if (e.key === 'Escape') (e.preventDefault(), setEdit(null), focusGrid())
                          }}
                        />
                      ) : (
                        <span className="cell-text">{shown}</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </NodeViewWrapper>
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    sheet: { insertSheet: (data?: Partial<SheetData>) => ReturnType }
  }
}

export const Sheet = Node.create({
  name: 'sheet',
  group: 'block',
  atom: true,
  draggable: false,
  addAttributes() {
    return {
      title: { default: DEFAULT.title },
      rows: { default: DEFAULT.rows },
      cols: { default: DEFAULT.cols },
      widths: { default: DEFAULT.widths },
      cells: { default: {} },
      fmt: { default: {} },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-sheet]', getAttrs: (el) => JSON.parse((el as HTMLElement).getAttribute('data-sheet') || '{}') }]
  },
  renderHTML({ HTMLAttributes, node }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-sheet': JSON.stringify(node.attrs) })]
  },
  addNodeView() {
    // Alle Maus- und Tastaturereignisse im Rechenblatt selbst behandeln
    return ReactNodeViewRenderer(SheetView, { stopEvent: ({ event }) => !event.type.startsWith('drag') && event.type !== 'drop' })
  },
  addCommands() {
    return {
      insertSheet:
        (data) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { ...DEFAULT, ...data } }),
    }
  },
})
