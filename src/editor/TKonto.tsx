import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { fmt } from './format'
import { BetragInput, KontoInput } from './inputs'

interface Posten {
  text: string
  betrag: number
}

function Seite({
  title,
  posten,
  saldo,
  ro,
  onChange,
}: {
  title: string
  posten: Posten[]
  saldo: number
  ro: boolean
  onChange: (p: Posten[]) => void
}) {
  return (
    <div className="tk-side">
      <div className="tk-title">{title}</div>
      {posten.map((p, i) => (
        <div className="tk-row" key={`${i}:${p.text}`}>
          <input
            className="tk-text"
            disabled={ro}
            placeholder="Gegenkonto / Text"
            defaultValue={p.text}
            onBlur={(e) => e.target.value !== p.text && onChange(posten.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))}
          />
          <BetragInput value={p.betrag} disabled={ro} onChange={(betrag) => onChange(posten.map((x, j) => (j === i ? { ...x, betrag } : x)))} />
          {!ro && (
            <button className="icon-btn ghost" title="Posten entfernen" onClick={() => onChange(posten.filter((_, j) => j !== i))}>
              ×
            </button>
          )}
        </div>
      ))}
      {saldo > 0 && (
        <div className="tk-row saldo">
          <span className="tk-text">Saldo</span>
          <span className="num">{fmt(saldo)}</span>
        </div>
      )}
      {!ro && (
        <button className="tk-add" onClick={() => onChange([...posten, { text: '', betrag: 0 }])}>
          + Posten
        </button>
      )}
    </div>
  )
}

function TKontoView({ node, updateAttributes, editor, selected }: NodeViewProps) {
  const ro = !editor.isEditable
  const soll = (node.attrs.soll as Posten[]) ?? []
  const haben = (node.attrs.haben as Posten[]) ?? []
  const sumS = soll.reduce((a, p) => a + (p.betrag || 0), 0)
  const sumH = haben.reduce((a, p) => a + (p.betrag || 0), 0)
  const diff = Math.round((sumS - sumH) * 100) / 100
  const total = Math.max(sumS, sumH)

  return (
    <NodeViewWrapper className={`block-card tkonto ${selected ? 'is-selected' : ''}`} contentEditable={false}>
      <div className="tk-head">
        <span className="tk-soll">Soll</span>
        <KontoInput value={node.attrs.name as string} disabled={ro} onChange={(name) => updateAttributes({ name })} />
        <span className="tk-haben">Haben</span>
      </div>
      <div className="tk-body">
        <Seite title="" posten={soll} saldo={diff < 0 ? -diff : 0} ro={ro} onChange={(s) => updateAttributes({ soll: s })} />
        <Seite title="" posten={haben} saldo={diff > 0 ? diff : 0} ro={ro} onChange={(h) => updateAttributes({ haben: h })} />
      </div>
      <div className="tk-foot">
        <span className="num">{fmt(total)}</span>
        <span className="num">{fmt(total)}</span>
      </div>
    </NodeViewWrapper>
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    tKonto: { insertTKonto: () => ReturnType }
  }
}

export const TKonto = Node.create({
  name: 'tKonto',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      name: { default: '' },
      soll: { default: [] as Posten[] },
      haben: { default: [] as Posten[] },
    }
  },
  parseHTML() {
    return [{ tag: 'div[data-tkonto]', getAttrs: (el) => JSON.parse((el as HTMLElement).getAttribute('data-tkonto') || '{}') }]
  },
  renderHTML({ HTMLAttributes, node }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-tkonto': JSON.stringify(node.attrs) })]
  },
  addNodeView() {
    return ReactNodeViewRenderer(TKontoView)
  },
  addCommands() {
    return {
      insertTKonto:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { name: '', soll: [{ text: 'AB', betrag: 0 }], haben: [{ text: '', betrag: 0 }] },
          }),
    }
  },
})
