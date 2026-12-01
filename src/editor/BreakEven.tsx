import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { useState } from 'react'
import { fmt } from './format'
import { BetragInput } from './inputs'

const W = 560
const H = 260
const PAD = { l: 64, r: 16, t: 14, b: 34 }

function niceStep(max: number, ticks = 5) {
  const raw = max / ticks
  const mag = 10 ** Math.floor(Math.log10(raw || 1))
  const n = raw / mag
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag
}

const num = new Intl.NumberFormat('de-AT', { maximumFractionDigits: 1 })

function BreakEvenView({ node, updateAttributes, editor, selected }: NodeViewProps) {
  const ro = !editor.isEditable
  const { fixkosten: kf, preis: p, kv } = node.attrs as { fixkosten: number; preis: number; kv: number }
  const [hover, setHover] = useState<number | null>(null)

  const db = p - kv
  const bep = db > 0 ? kf / db : null
  const xMax = bep ? Math.ceil((bep * 2) / niceStep(bep * 2)) * niceStep(bep * 2) : 100
  const yMax0 = Math.max(p * xMax, kf + kv * xMax, 1)
  const yStep = niceStep(yMax0)
  const yMax = Math.ceil(yMax0 / yStep) * yStep
  const xStep = niceStep(xMax)

  const sx = (x: number) => PAD.l + (x / xMax) * (W - PAD.l - PAD.r)
  const sy = (y: number) => H - PAD.b - (y / yMax) * (H - PAD.t - PAD.b)

  const ticksX = Array.from({ length: Math.floor(xMax / xStep) + 1 }, (_, i) => i * xStep)
  const ticksY = Array.from({ length: Math.floor(yMax / yStep) + 1 }, (_, i) => i * yStep)

  const hx = hover ?? null
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const x = ((px - PAD.l) / (W - PAD.l - PAD.r)) * xMax
    setHover(x >= 0 && x <= xMax ? Math.round(x) : null)
  }

  return (
    <NodeViewWrapper className={`block-card breakeven ${selected ? 'is-selected' : ''}`} contentEditable={false}>
      <div className="block-head">
        <span className="block-label">Break-even-Analyse</span>
        <span className="be-result">
          {bep === null ? 'Kein Break-even: Preis muss über k_v liegen' : `BEP bei ${num.format(bep)} Stk · Umsatz ${fmt(bep * p)} €`}
        </span>
      </div>
      <div className="be-params">
        <label>
          <span>
            Fixkosten K<sub>f</sub>
          </span>
          <BetragInput value={kf} disabled={ro} suffix="€" onChange={(v) => updateAttributes({ fixkosten: v })} />
        </label>
        <label>
          <span>Preis p</span>
          <BetragInput value={p} disabled={ro} suffix="€" onChange={(v) => updateAttributes({ preis: v })} />
        </label>
        <label>
          <span>
            variable Stückkosten k<sub>v</sub>
          </span>
          <BetragInput value={kv} disabled={ro} suffix="€" onChange={(v) => updateAttributes({ kv: v })} />
        </label>
        <div className="be-db">
          db = <strong>{fmt(db)} €</strong>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="be-chart"
        role="img"
        aria-label={`Kosten- und Erlösgerade, Break-even bei ${bep ? num.format(bep) : '–'} Stück`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {ticksY.map((y) => (
          <g key={`y${y}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(y)} y2={sy(y)} className="grid" />
            <text x={PAD.l - 6} y={sy(y) + 4} className="tick" textAnchor="end">
              {num.format(y)}
            </text>
          </g>
        ))}
        {ticksX.map((x) => (
          <text key={`x${x}`} x={sx(x)} y={H - PAD.b + 16} className="tick" textAnchor="middle">
            {num.format(x)}
          </text>
        ))}
        <text x={W - PAD.r} y={H - 4} className="axis-label" textAnchor="end">
          Menge x
        </text>
        {bep !== null && (
          <>
            <polygon className="zone-loss" points={`${sx(0)},${sy(0)} ${sx(0)},${sy(kf)} ${sx(bep)},${sy(bep * p)}`} />
            <polygon className="zone-profit" points={`${sx(bep)},${sy(bep * p)} ${sx(xMax)},${sy(p * xMax)} ${sx(xMax)},${sy(kf + kv * xMax)}`} />
          </>
        )}
        <line x1={sx(0)} y1={sy(kf)} x2={sx(xMax)} y2={sy(kf)} className="line-kf" />
        <line x1={sx(0)} y1={sy(kf)} x2={sx(xMax)} y2={sy(kf + kv * xMax)} className="line-k" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(xMax)} y2={sy(p * xMax)} className="line-e" />
        {bep !== null && (
          <>
            <line x1={sx(bep)} x2={sx(bep)} y1={sy(bep * p)} y2={sy(0)} className="bep-drop" />
            <circle cx={sx(bep)} cy={sy(bep * p)} r={5} className="bep-dot" />
          </>
        )}
        {hx !== null && (
          <g>
            <line x1={sx(hx)} x2={sx(hx)} y1={PAD.t} y2={sy(0)} className="hover-line" />
            <circle cx={sx(hx)} cy={sy(p * hx)} r={3.5} className="dot-e" />
            <circle cx={sx(hx)} cy={sy(kf + kv * hx)} r={3.5} className="dot-k" />
          </g>
        )}
        <line x1={PAD.l} x2={W - PAD.r} y1={sy(0)} y2={sy(0)} className="axis" />
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={sy(0)} className="axis" />
      </svg>
      <div className="be-legend">
        <span className="lg lg-e">Erlös E = p · x</span>
        <span className="lg lg-k">Kosten K = K<sub>f</sub> + k<sub>v</sub> · x</span>
        <span className="lg lg-kf">Fixkosten</span>
        {hx !== null && (
          <span className="be-read">
            x = {num.format(hx)}: E = {fmt(p * hx)} · K = {fmt(kf + kv * hx)} ·{' '}
            <strong className={p * hx - (kf + kv * hx) >= 0 ? 'pos' : 'neg'}>
              {p * hx - (kf + kv * hx) >= 0 ? 'Gewinn' : 'Verlust'} {fmt(Math.abs(p * hx - (kf + kv * hx)))}
            </strong>
          </span>
        )}
      </div>
    </NodeViewWrapper>
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    breakEven: { insertBreakEven: () => ReturnType }
  }
}

export const BreakEven = Node.create({
  name: 'breakEven',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return { fixkosten: { default: 10000 }, preis: { default: 40 }, kv: { default: 20 } }
  },
  parseHTML() {
    return [{ tag: 'div[data-breakeven]', getAttrs: (el) => JSON.parse((el as HTMLElement).getAttribute('data-breakeven') || '{}') }]
  },
  renderHTML({ HTMLAttributes, node }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-breakeven': JSON.stringify(node.attrs) })]
  },
  addNodeView() {
    return ReactNodeViewRenderer(BreakEvenView)
  },
  addCommands() {
    return {
      insertBreakEven:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name }),
    }
  },
})
