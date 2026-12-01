import { Node, mergeAttributes } from '@tiptap/core'
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import katex from 'katex'
import { useEffect, useMemo, useRef, useState } from 'react'

export function renderTex(latex: string, displayMode = true) {
  try {
    return katex.renderToString(latex || '\\square', { displayMode, throwOnError: false, strict: false })
  } catch {
    return `<span class="tex-error">${latex}</span>`
  }
}

function MathView({ node, updateAttributes, selected, deleteNode, editor }: NodeViewProps) {
  const latex = node.attrs.latex as string
  const [editing, setEditing] = useState(!latex)
  const [draft, setDraft] = useState(latex)
  const ref = useRef<HTMLTextAreaElement>(null)
  const html = useMemo(() => renderTex(editing ? draft : latex), [editing, draft, latex])

  useEffect(() => {
    if (editing) ref.current?.focus()
  }, [editing])

  const commit = () => {
    setEditing(false)
    if (!draft.trim()) deleteNode()
    else if (draft !== latex) updateAttributes({ latex: draft })
  }

  return (
    <NodeViewWrapper className={`block-math ${selected ? 'is-selected' : ''}`} contentEditable={false}>
      <div
        className="math-render"
        dangerouslySetInnerHTML={{ __html: html }}
        onClick={() => editor.isEditable && (setDraft(latex), setEditing(true))}
        title="Klicken zum Bearbeiten"
      />
      {editing && (
        <div className="math-edit">
          <textarea
            ref={ref}
            value={draft}
            rows={Math.min(6, draft.split('\n').length + 1)}
            spellCheck={false}
            placeholder="LaTeX, z. B. x_{BEP} = \frac{K_f}{p - k_v}"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), commit())
              if (e.key === 'Escape') (setDraft(latex), setEditing(false))
            }}
          />
          <span className="hint">Enter übernehmen · Shift+Enter neue Zeile · Esc abbrechen</span>
        </div>
      )}
    </NodeViewWrapper>
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mathBlock: { insertMath: (latex?: string) => ReturnType }
  }
}

export const MathBlock = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return { latex: { default: '' } }
  },
  parseHTML() {
    return [{ tag: 'div[data-math]', getAttrs: (el) => ({ latex: (el as HTMLElement).getAttribute('data-math') }) }]
  },
  renderHTML({ HTMLAttributes, node }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-math': node.attrs.latex })]
  },
  addNodeView() {
    return ReactNodeViewRenderer(MathView)
  },
  addCommands() {
    return {
      insertMath:
        (latex = '') =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { latex } }),
    }
  },
})
