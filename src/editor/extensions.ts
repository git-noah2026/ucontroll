import Highlight from '@tiptap/extension-highlight'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extensions'
import StarterKit from '@tiptap/starter-kit'
import { Sheet } from '../sheet/Sheet'
import { BreakEven } from './BreakEven'
import { Buchungssatz } from './Buchungssatz'
import { Callout } from './Callout'
import { MathBlock } from './MathBlock'
import { TKonto } from './TKonto'

export const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false, autolink: true },
  }),
  Highlight,
  Placeholder.configure({
    includeChildren: true,
    placeholder: ({ node }) => (node.type.name === 'heading' ? 'Überschrift' : 'Schreib los … oder füge oben einen Baustein ein'),
  }),
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader,
  TableCell,
  MathBlock,
  Callout,
  Buchungssatz,
  TKonto,
  BreakEven,
  Sheet,
]
