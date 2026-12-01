import Highlight from '@tiptap/extension-highlight'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extensions'
import StarterKit from '@tiptap/starter-kit'
import { BreakEven } from './BreakEven'
import { Buchungssatz } from './Buchungssatz'
import { MathBlock } from './MathBlock'
import { Merke } from './Merke'
import { TKonto } from './TKonto'

export const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, autolink: true },
  }),
  Highlight,
  Placeholder.configure({
    placeholder: ({ node }) => (node.type.name === 'heading' ? 'Überschrift' : 'Schreib los … oder füge oben einen Buchungssatz ein'),
  }),
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader,
  TableCell,
  MathBlock,
  Merke,
  Buchungssatz,
  TKonto,
  BreakEven,
]
