import type { Editor } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '../components/Icon'
import { SHEET_PRESETS } from '../data/sheets'
import { KASTEN, type KastenArt } from './Callout'

type BlockType = 'p' | 'h1' | 'h2' | 'h3'

/** Aufklappmenü, das über dem Editor schwebt (die Leiste selbst scrollt horizontal). */
function Dropdown({ label, icon, children }: { label: string; icon: IconName; children: (close: () => void) => React.ReactNode }) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const close = () => setPos(null)

  useEffect(() => {
    if (!pos) return
    const down = (e: MouseEvent) => {
      if (!menu.current?.contains(e.target as HTMLElement) && !btn.current?.contains(e.target as HTMLElement)) close()
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('mousedown', down)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('mousedown', down)
      window.removeEventListener('keydown', key)
    }
  }, [pos])

  return (
    <>
      <button
        ref={btn}
        className={`tb with-text ${pos ? 'active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (pos) return close()
          const r = btn.current!.getBoundingClientRect()
          setPos({ left: Math.min(r.left, window.innerWidth - 300), top: r.bottom + 4 })
        }}
      >
        <Icon name={icon} />
        <span>{label}</span>
        <span className="caret">▾</span>
      </button>
      {pos && (
        <div ref={menu} className="menu dropdown" role="menu" style={{ left: pos.left, top: pos.top }} onMouseDown={(e) => e.preventDefault()}>
          {children(close)}
        </div>
      )}
    </>
  )
}

export function Toolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return <div className="toolbar" />
  const chain = () => editor.chain().focus()
  const block: BlockType = editor.isActive('heading', { level: 1 })
    ? 'h1'
    : editor.isActive('heading', { level: 2 })
      ? 'h2'
      : editor.isActive('heading', { level: 3 })
        ? 'h3'
        : 'p'
  const inTable = editor.isActive('table')
  const inKasten = editor.isActive('merke')

  const btn = (label: string, icon: IconName, run: () => void, active = false, text?: string) => (
    <button
      className={`tb ${active ? 'active' : ''} ${text ? 'with-text' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      <Icon name={icon} />
      {text && <span>{text}</span>}
    </button>
  )

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatierung">
      <select
        className="tb-select"
        value={block}
        aria-label="Absatzformat"
        onChange={(e) => {
          const v = e.target.value as BlockType
          if (v === 'p') chain().setParagraph().run()
          else chain().setHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run()
        }}
      >
        <option value="p">Text</option>
        <option value="h1">Überschrift 1</option>
        <option value="h2">Überschrift 2</option>
        <option value="h3">Überschrift 3</option>
      </select>
      <span className="tb-sep" />
      {btn('Fett (Strg+B)', 'bold', () => chain().toggleBold().run(), editor.isActive('bold'))}
      {btn('Kursiv (Strg+I)', 'italic', () => chain().toggleItalic().run(), editor.isActive('italic'))}
      {btn('Unterstrichen (Strg+U)', 'underline', () => chain().toggleUnderline().run(), editor.isActive('underline'))}
      {btn('Markieren', 'highlight', () => chain().toggleHighlight().run(), editor.isActive('highlight'))}
      <span className="tb-sep" />
      {btn('Aufzählung', 'list', () => chain().toggleBulletList().run(), editor.isActive('bulletList'))}
      {btn('Nummerierung', 'listOrdered', () => chain().toggleOrderedList().run(), editor.isActive('orderedList'))}
      <Dropdown label="Kasten" icon="merke">
        {(close) => (
          <>
            <div className="menu-label">{inKasten ? 'Kasten ändern' : 'Absatz in Kasten setzen'}</div>
            {(Object.keys(KASTEN) as KastenArt[]).map((art) => (
              <button key={art} className={`menu-item kasten-item k-${art}`} onClick={() => (chain().setKasten(art).run(), close())}>
                <span className="k-dot" /> {KASTEN[art].label}
              </button>
            ))}
            {inKasten && (
              <button className="menu-item" onClick={() => (chain().removeKasten().run(), close())}>
                Kasten entfernen
              </button>
            )}
          </>
        )}
      </Dropdown>
      <span className="tb-sep" />
      <div className="tb-blocks">
        {btn('Buchungssatz einfügen', 'buchung', () => chain().insertBuchung().run(), false, 'Buchung')}
        {btn('T-Konto einfügen', 'tkonto', () => chain().insertTKonto().run(), false, 'T-Konto')}
        <Dropdown label="Rechenblatt" icon="table">
          {(close) => (
            <div className="preset-menu">
              {[1, 2, 3, 4, 5].map((jg) => (
                <div key={jg}>
                  <div className="menu-label">{jg === 1 ? 'Allgemein & 1. Jahrgang' : `${jg}. Jahrgang`}</div>
                  {SHEET_PRESETS.filter((p) => p.jahrgang === jg).map((p) => (
                    <button key={p.id} className="menu-item" onClick={() => (chain().insertSheet(p.build()).run(), close())}>
                      {p.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Dropdown>
        {btn('Formel einfügen', 'formel', () => chain().insertMath().run(), false, 'Formel')}
        {btn('Tabelle einfügen', 'table', () => chain().insertTable({ rows: 4, cols: 3, withHeaderRow: true }).run(), false, 'Tabelle')}
        {btn('Break-even-Diagramm einfügen', 'chart', () => chain().insertBreakEven().run(), false, 'Break-even')}
      </div>
      {inTable && (
        <>
          <span className="tb-sep" />
          {btn('Zeile darunter', 'rowAdd', () => chain().addRowAfter().run())}
          {btn('Spalte rechts', 'colAdd', () => chain().addColumnAfter().run())}
          {btn('Zeile löschen', 'rowDel', () => chain().deleteRow().run())}
          {btn('Spalte löschen', 'colDel', () => chain().deleteColumn().run())}
          {btn('Tabelle löschen', 'trash', () => chain().deleteTable().run())}
        </>
      )}
      <span className="tb-spacer" />
      {btn('Rückgängig (Strg+Z)', 'undo', () => chain().undo().run())}
      {btn('Wiederholen (Strg+Y)', 'redo', () => chain().redo().run())}
    </div>
  )
}
