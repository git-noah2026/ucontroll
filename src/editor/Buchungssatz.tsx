import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { Icon } from '../components/Icon'
import { fmt } from './format'
import { BetragInput, KontoInput } from './inputs'

export interface BuchungLine {
  seite: 'S' | 'H'
  konto: string
  betrag: number
}

const r2 = (n: number) => Math.round(n * 100) / 100
const kontoNr = (k: string) => k.trim().slice(0, 4)

function BuchungView({ node, updateAttributes, editor, selected, deleteNode }: NodeViewProps) {
  const lines = (node.attrs.lines as BuchungLine[]) ?? []
  const text = (node.attrs.text as string) ?? ''
  const nr = (node.attrs.nr as string) ?? ''
  const ansicht = (node.attrs.ansicht as 'lr' | 'an') ?? 'lr'
  const ro = !editor.isEditable
  const soll = lines.filter((l) => l.seite === 'S')
  const haben = lines.filter((l) => l.seite === 'H')
  const sumS = soll.reduce((a, l) => a + (l.betrag || 0), 0)
  const sumH = haben.reduce((a, l) => a + (l.betrag || 0), 0)
  const diff = r2(sumS - sumH)

  const save = (next: BuchungLine[]) =>
    updateAttributes({ lines: [...next.filter((l) => l.seite === 'S'), ...next.filter((l) => l.seite === 'H')] })
  const set = (l: BuchungLine, patch: Partial<BuchungLine>) => save(lines.map((x) => (x === l ? { ...x, ...patch } : x)))
  const remove = (l: BuchungLine) => save(lines.filter((x) => x !== l))
  const add = (seite: 'S' | 'H') => {
    const missing = seite === 'H' ? diff : -diff
    save([...lines, { seite, konto: '', betrag: missing > 0 ? missing : 0 }])
  }

  /** Vorsteuer (Soll) bzw. Umsatzsteuer (Haben) zu den Nettobeträgen ergänzen. */
  const steuer = (satz: number) => {
    const next = lines.map((l) => ({ ...l }))
    const hasVSt = lines.some((l) => l.seite === 'S' && /^25/.test(kontoNr(l.konto)))
    const hasUSt = lines.some((l) => l.seite === 'H' && /^35/.test(kontoNr(l.konto)))
    const nettoS = soll.filter((l) => /^[0567]/.test(kontoNr(l.konto)) || /^1[0-6]/.test(kontoNr(l.konto))).reduce((a, l) => a + l.betrag, 0)
    const nettoH = haben.filter((l) => /^4/.test(kontoNr(l.konto))).reduce((a, l) => a + l.betrag, 0)
    if (nettoS > 0 && !hasVSt) next.push({ seite: 'S', konto: '2500 Vorsteuer (VSt)', betrag: r2(nettoS * satz) })
    if (nettoH > 0 && !hasUSt) next.push({ seite: 'H', konto: '3500 Umsatzsteuer (USt)', betrag: r2(nettoH * satz) })
    // Gegenkonto (Kassa, Bank, Forderung, Verbindlichkeit) auf den Bruttobetrag bringen
    const sS = next.filter((l) => l.seite === 'S').reduce((a, l) => a + l.betrag, 0)
    const sH = next.filter((l) => l.seite === 'H').reduce((a, l) => a + l.betrag, 0)
    const d = r2(sS - sH)
    if (d !== 0) {
      const side: 'S' | 'H' = d > 0 ? 'H' : 'S'
      const gegen = next.filter((l) => l.seite === side && /^(2[0-8]|3[0-3])/.test(kontoNr(l.konto)))
      if (gegen.length === 1) gegen[0].betrag = r2(gegen[0].betrag + Math.abs(d))
    }
    save(next)
  }

  const lineRow = (l: BuchungLine, i: number, showAn: boolean) => (
    <div className={`bs-row ${l.seite === 'H' ? 'haben' : 'soll'}`} key={`${l.seite}${i}`}>
      {showAn && <span className="bs-an">{l.seite === 'H' ? 'an' : ''}</span>}
      <KontoInput value={l.konto} disabled={ro} onChange={(konto) => set(l, { konto })} />
      <BetragInput value={l.betrag} disabled={ro} onChange={(betrag) => set(l, { betrag })} />
      {!ro && (
        <button className="icon-btn ghost" title="Zeile entfernen" onClick={() => remove(l)}>
          ×
        </button>
      )}
    </div>
  )

  return (
    <NodeViewWrapper className={`block-card buchung ${selected ? 'is-selected' : ''}`} contentEditable={false}>
      <div className="block-head">
        <span className="block-label">Buchungssatz</span>
        <input
          className="bs-nr"
          placeholder="Nr."
          title="Geschäftsfall- oder Belegnummer"
          disabled={ro}
          defaultValue={nr}
          key={`nr${nr}`}
          onBlur={(e) => e.target.value !== nr && updateAttributes({ nr: e.target.value })}
        />
        <input
          className="bs-text"
          placeholder="Geschäftsfall / Buchungstext"
          disabled={ro}
          defaultValue={text}
          key={`t${text}`}
          onBlur={(e) => e.target.value !== text && updateAttributes({ text: e.target.value })}
        />
        <span className={`balance ${diff === 0 ? 'ok' : 'bad'}`}>
          {diff === 0 ? `Soll = Haben` : `${fmt(Math.abs(diff))} fehlen im ${diff > 0 ? 'Haben' : 'Soll'}`}
        </span>
        {!ro && (
          <>
            <select
              className="tb-select small"
              title="Vorsteuer bzw. Umsatzsteuer zu Nettobeträgen ergänzen"
              value=""
              onChange={(e) => e.target.value && steuer(Number(e.target.value))}
            >
              <option value="">+ Steuer</option>
              <option value="0.2">20 % USt/VSt</option>
              <option value="0.1">10 % USt/VSt</option>
              <option value="0.13">13 % USt/VSt</option>
            </select>
            <button
              className="icon-btn small"
              title={ansicht === 'lr' ? 'Als „Soll an Haben“ anzeigen' : 'Links-Rechts-Ansicht'}
              onClick={() => updateAttributes({ ansicht: ansicht === 'lr' ? 'an' : 'lr' })}
            >
              <Icon name="buchung" size={14} />
            </button>
            <button className="icon-btn small" title="Buchungssatz löschen" onClick={() => deleteNode()}>
              <Icon name="trash" size={14} />
            </button>
          </>
        )}
      </div>

      {ansicht === 'lr' ? (
        <div className="bs-lr">
          <div className="bs-side">
            <div className="bs-side-head">Soll</div>
            {soll.map((l, i) => lineRow(l, i, false))}
            {!ro && (
              <button className="tk-add" onClick={() => add('S')}>
                + Soll-Konto
              </button>
            )}
          </div>
          <div className="bs-side">
            <div className="bs-side-head">Haben</div>
            {haben.map((l, i) => lineRow(l, i, false))}
            {!ro && (
              <button className="tk-add" onClick={() => add('H')}>
                + Haben-Konto
              </button>
            )}
          </div>
          <div className="bs-sum">
            <span>Summe</span>
            <span className="num">{fmt(sumS)}</span>
          </div>
          <div className="bs-sum">
            <span>Summe</span>
            <span className="num">{fmt(sumH)}</span>
          </div>
        </div>
      ) : (
        <>
          <div className="bs-body">
            {soll.map((l, i) => lineRow(l, i, true))}
            {haben.map((l, i) => lineRow(l, i, true))}
          </div>
          {!ro && (
            <div className="block-actions">
              <button onClick={() => add('S')}>+ Soll</button>
              <button onClick={() => add('H')}>+ Haben</button>
            </div>
          )}
        </>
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
      nr: { default: '' },
      ansicht: { default: 'lr' },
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
            attrs: { lines: [{ seite: 'S', konto: '', betrag: 0 }, { seite: 'H', konto: '', betrag: 0 }], text: '', nr: '', ansicht: 'lr' },
          }),
    }
  },
})
