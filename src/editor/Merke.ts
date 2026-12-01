import { Node, mergeAttributes } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    merke: { toggleMerke: () => ReturnType }
  }
}

/** Hervorgehobene „Merke“-Box für Regeln und Definitionen. */
export const Merke = Node.create({
  name: 'merke',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML() {
    return [{ tag: 'aside[data-merke]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['aside', mergeAttributes(HTMLAttributes, { 'data-merke': '', class: 'merke' }), 0]
  },
  addCommands() {
    return {
      toggleMerke:
        () =>
        ({ commands }) =>
          commands.toggleWrap(this.name),
    }
  },
})
