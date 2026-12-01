import type { JSONContent } from '@tiptap/react'

export interface Folder {
  id: string
  name: string
  parentId: string | null
  position: number
  createdAt: string
  updatedAt: string
}

export interface Note {
  id: string
  title: string
  folderId: string | null
  content: JSONContent
  tags: string[]
  favorite: boolean
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

/** Ein Löschvermerk, damit endgültig gelöschte Einträge auch in der Cloud verschwinden. */
export interface Tombstone {
  id: string
  kind: 'note' | 'folder'
  deletedAt: string
}

export interface AppData {
  version: 1
  folders: Folder[]
  notes: Note[]
  tombstones: Tombstone[]
  /** Server-Cursor: höchster `server_updated_at`, der schon geholt wurde. */
  lastSync: string | null
  /** Lokale Uhrzeit des letzten erfolgreichen Uploads. */
  lastPush: string | null
}

export type View =
  | { kind: 'note'; id: string }
  | { kind: 'all' }
  | { kind: 'favorites' }
  | { kind: 'formeln' }
  | { kind: 'lehrplan' }
  | { kind: 'trash' }
  | { kind: 'folder'; id: string }
