import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { useState } from 'react'

export const KASTEN = {
  merke: { label: 'Merke' },
  definition: { label: 'Definition' },
  beispiel: { label: 'Beispiel' },
  achtung: { label: 'Achtung' },
  aufgabe: { label: 'Aufgabe' },
  loesung: { label: 'Lösung' },
  textfeld: { label: 'Textfeld' },
} as const
export type KastenArt = keyof typeof KASTEN

function CalloutView({ node, updateAttributes, editor }: NodeViewProps) {
  const art = (node.attrs.art as KastenArt) in KASTEN ? (node.attrs.art as KastenArt) : 'merke'
  const titel = (node.attrs.titel as string) ?? ''
  const ro = !editor.isEditable
  // Lösungen sind beim Öffnen zugeklappt – zum Selbsttesten
  const [open, setOpen] = useState(art !== 'loesung')

  return (
    <NodeViewWrapper as="aside" className={`callout callout-${art} ${open ? '' : 'closed'}`} data-art={art}>
      <div className="callout-head" contentEditable={false}>
        {ro ? (
          <span className="callout-art">{KASTEN[art].label}</span>
        ) : (
          <select className="callout-art" value={art} aria-label="Art des Kastens" onChange={(e) => updateAttributes({ art: e.target.value })}>
            {Object.entries(KASTEN).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        )}
        <input
          className="callout-title"
          placeholder={ro ? '' : 'Überschrift (optional)'}
          disabled={ro}
          defaultValue={titel}
          key={titel}
          onBlur={(e) => e.target.value !== titel && updateAttributes({ titel: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        {art === 'loesung' && (
          <button className="callout-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? 'verbergen' : 'anzeigen'}
          </button>
        )}
      </div>
      <NodeViewContent className="callout-body" />
    </NodeViewWrapper>
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    merke: {
      toggleMerke: () => ReturnType
      setKasten: (art: KastenArt) => ReturnType
      removeKasten: () => ReturnType
    }
  }
}

/** Kasten für Merksätze, Definitionen, Beispiele, Aufgaben, Lösungen und freie Textfelder. */
export const Callout = Node.create({
  name: 'merke',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return {
      art: { default: 'merke', parseHTML: (el) => el.getAttribute('data-art') || 'merke' },
      titel: { default: '', parseHTML: (el) => el.getAttribute('data-titel') || '' },
    }
  },
  parseHTML() {
    return [{ tag: 'aside[data-merke]' }]
  },
  renderHTML({ HTMLAttributes, node }) {
    return [
      'aside',
      mergeAttributes(HTMLAttributes, { 'data-merke': '', 'data-art': node.attrs.art, 'data-titel': node.attrs.titel, class: `callout callout-${node.attrs.art}` }),
      0,
    ]
  },
  addNodeView() {
    return ReactNodeViewRenderer(CalloutView)
  },
  addKeyboardShortcuts() {
    return {
      // Enter in einer leeren letzten Zeile verlässt den Kasten (wie bei Listen)
      Enter: ({ editor }) => {
        const { $from, empty } = editor.state.selection
        if (!empty || $from.parent.type.name !== 'paragraph' || $from.parent.content.size > 0) return false
        const box = $from.node(-1)
        if (box?.type.name !== this.name || box.childCount < 2 || $from.index(-1) !== box.childCount - 1) return false
        return editor.commands.lift(this.name)
      },
    }
  },
  addCommands() {
    return {
      toggleMerke:
        () =>
        ({ commands }) =>
          commands.toggleWrap(this.name),
      setKasten:
        (art) =>
        ({ editor, commands }) =>
          editor.isActive(this.name) ? commands.updateAttributes(this.name, { art }) : commands.wrapIn(this.name, { art }),
      removeKasten:
        () =>
        ({ commands }) =>
          commands.lift(this.name),
    }
  },
})
