import type { Editor } from '@tiptap/react'
import { Icon } from '../components/Icon'

type BlockType = 'p' | 'h1' | 'h2' | 'h3'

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

  const btn = (label: string, icon: Parameters<typeof Icon>[0]['name'], run: () => void, active = false, text?: string) => (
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
      {btn('Merke-Box', 'merke', () => chain().toggleMerke().run(), editor.isActive('merke'))}
      <span className="tb-sep" />
      <div className="tb-blocks">
        {btn('Buchungssatz einfügen', 'buchung', () => chain().insertBuchung().run(), false, 'Buchung')}
        {btn('T-Konto einfügen', 'tkonto', () => chain().insertTKonto().run(), false, 'T-Konto')}
        {btn('Formel einfügen', 'formel', () => chain().insertMath().run(), false, 'Formel')}
        {btn(
          'Tabelle einfügen (z. B. Kalkulationsschema, BAB)',
          'table',
          () => chain().insertTable({ rows: 4, cols: 3, withHeaderRow: true }).run(),
          false,
          'Tabelle',
        )}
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
