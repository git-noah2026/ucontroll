import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { fmt } from './format'
import { BetragInput, KontoInput } from './inputs'

export interface BuchungLine {
  seite: 'S' | 'H'
  konto: string
  betrag: number
}

function BuchungView({ node, updateAttributes, editor, selected }: NodeViewProps) {
  const lines = (node.attrs.lines as BuchungLine[]) ?? []
  const text = (node.attrs.text as string) ?? ''
  const ro = !editor.isEditable
  const soll = lines.filter((l) => l.seite === 'S')
  const haben = lines.filter((l) => l.seite === 'H')
  const sumS = soll.reduce((a, l) => a + (l.betrag || 0), 0)
  const sumH = haben.reduce((a, l) => a + (l.betrag || 0), 0)
  const diff = Math.round((sumS - sumH) * 100) / 100

  const set = (i: number, patch: Partial<BuchungLine>) =>
    updateAttributes({ lines: lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) })
  const add = (seite: 'S' | 'H') => {
    // Haben-Zeilen stehen immer nach den Soll-Zeilen
    const missing = seite === 'H' ? diff : -diff
    const next = [...lines, { seite, konto: '', betrag: missing > 0 ? missing : 0 }]
    updateAttributes({ lines: [...next.filter((l) => l.seite === 'S'), ...next.filter((l) => l.seite === 'H')] })
  }
  const remove = (i: number) => updateAttributes({ lines: lines.filter((_, j) => j !== i) })

  const row = (l: BuchungLine) => {
    const i = lines.indexOf(l)
    return (
      <div className={`bs-row ${l.seite === 'H' ? 'haben' : 'soll'}`} key={i}>
        <span className="bs-an">{l.seite === 'H' ? 'an' : ''}</span>
        <KontoInput value={l.konto} disabled={ro} onChange={(konto) => set(i, { konto })} />
        <BetragInput value={l.betrag} disabled={ro} onChange={(betrag) => set(i, { betrag })} />
        {!ro && (
          <button className="icon-btn ghost" title="Zeile entfernen" onClick={() => remove(i)}>
            ×
          </button>
        )}
      </div>
    )
  }

  return (
    <NodeViewWrapper className={`block-card buchung ${selected ? 'is-selected' : ''}`} contentEditable={false}>
      <div className="block-head">
        <span className="block-label">Buchungssatz</span>
        <input
          className="bs-text"
          placeholder="Buchungstext (optional)"
          disabled={ro}
          defaultValue={text}
          onBlur={(e) => e.target.value !== text && updateAttributes({ text: e.target.value })}
        />
        <span className={`balance ${diff === 0 ? 'ok' : 'bad'}`}>
          {diff === 0 ? `Soll = Haben · ${fmt(sumS)}` : `${fmt(Math.abs(diff))} fehlen im ${diff > 0 ? 'Haben' : 'Soll'}`}
        </span>
      </div>
      <div className="bs-body">
        {soll.map(row)}
        {haben.map(row)}
      </div>
      {!ro && (
        <div className="block-actions">
          <button onClick={() => add('S')}>+ Soll</button>
          <button onClick={() => add('H')}>+ Haben</button>
        </div>
      )}
    </NodeViewWrapper>
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    buchungssatz: { insertBuchung: () => ReturnType }
  }
}

export const Buchungssatz = Node.create({
  name: 'buchungssatz',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      lines: { default: [] as BuchungLine[] },
      text: { default: '' },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-buchung]', getAttrs: (el) => JSON.parse((el as HTMLElement).getAttribute('data-buchung') || '{}') }]
  },
  renderHTML({ HTMLAttributes, node }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-buchung': JSON.stringify(node.attrs) })]
  },
  addNodeView() {
    return ReactNodeViewRenderer(BuchungView)
  },
  addCommands() {
    return {
      insertBuchung:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { lines: [{ seite: 'S', konto: '', betrag: 0 }, { seite: 'H', konto: '', betrag: 0 }], text: '' },
          }),
    }
  },
})
