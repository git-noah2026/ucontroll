import { useSyncExternalStore } from 'react'
import type { JSONContent } from '@tiptap/react'
import type { AppData, Folder, Note } from './types'
import { welcomeNote } from './data/welcome'

const KEY = 'ucontroll:data'

const now = () => new Date().toISOString()
export const uid = () => crypto.randomUUID()

function seed(): AppData {
  const t = now()
  const folders: Folder[] = [1, 2, 3, 4, 5].map((n) => ({
    id: `jg-${n}`,
    name: `${n}. Jahrgang`,
    parentId: null,
    position: n,
    createdAt: t,
    updatedAt: t,
  }))
  return {
    version: 1,
    folders,
    notes: [{ ...welcomeNote(), folderId: 'jg-1', createdAt: t, updatedAt: t }],
    tombstones: [],
    lastSync: null,
    lastPush: null,
  }
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const d = JSON.parse(raw) as AppData
      if (d && d.version === 1) return { ...d, tombstones: d.tombstones ?? [], lastSync: d.lastSync ?? null, lastPush: d.lastPush ?? null }
    }
  } catch {
    /* kaputte Daten → neu anfangen */
  }
  return seed()
}

let state: AppData = load()
const listeners = new Set<() => void>()
const changeListeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch (e) {
    console.error('Speichern fehlgeschlagen', e)
  }
}

/** Ersetzt den Zustand. `local` = vom Benutzer ausgelöst (löst Cloud-Sync aus). */
export function setState(next: AppData, local = true) {
  state = next
  persist()
  listeners.forEach((l) => l())
  if (local) changeListeners.forEach((l) => l())
}

export const getState = () => state

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function onLocalChange(l: () => void) {
  changeListeners.add(l)
  return () => changeListeners.delete(l)
}

export function useStore<T>(select: (s: AppData) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

// Andere Tabs mitbekommen
window.addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue) {
    state = JSON.parse(e.newValue)
    listeners.forEach((l) => l())
  }
})

/* ---------------- Notizen ---------------- */

export function createNote(init: Partial<Pick<Note, 'title' | 'folderId' | 'content' | 'tags'>> = {}): Note {
  const t = now()
  const note: Note = {
    id: uid(),
    title: init.title ?? '',
    folderId: init.folderId ?? null,
    content: init.content ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    tags: init.tags ?? [],
    favorite: false,
    deletedAt: null,
    createdAt: t,
    updatedAt: t,
  }
  setState({ ...state, notes: [note, ...state.notes] })
  return note
}

export function updateNote(id: string, patch: Partial<Omit<Note, 'id' | 'createdAt'>>) {
  setState({
    ...state,
    notes: state.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now() } : n)),
  })
}

export function appendToNote(id: string, blocks: JSONContent[]) {
  const n = state.notes.find((x) => x.id === id)
  if (!n) return
  updateNote(id, { content: { ...n.content, content: [...(n.content.content ?? []), ...blocks] } })
}

export const trashNote = (id: string) => updateNote(id, { deletedAt: now() })
export const restoreNote = (id: string) => updateNote(id, { deletedAt: null })
export const toggleFavorite = (id: string) => {
  const n = state.notes.find((x) => x.id === id)
  if (n) updateNote(id, { favorite: !n.favorite })
}

export function purgeNote(id: string) {
  setState({
    ...state,
    notes: state.notes.filter((n) => n.id !== id),
    tombstones: [...state.tombstones, { id, kind: 'note', deletedAt: now() }],
  })
}

export function emptyTrash() {
  const gone = state.notes.filter((n) => n.deletedAt)
  setState({
    ...state,
    notes: state.notes.filter((n) => !n.deletedAt),
    tombstones: [...state.tombstones, ...gone.map((n) => ({ id: n.id, kind: 'note' as const, deletedAt: now() }))],
  })
}

/* ---------------- Ordner ---------------- */

export function createFolder(name: string, parentId: string | null = null): Folder {
  const t = now()
  const siblings = state.folders.filter((f) => f.parentId === parentId)
  const folder: Folder = {
    id: uid(),
    name,
    parentId,
    position: Math.max(0, ...siblings.map((s) => s.position)) + 1,
    createdAt: t,
    updatedAt: t,
  }
  setState({ ...state, folders: [...state.folders, folder] })
  return folder
}

export function renameFolder(id: string, name: string) {
  setState({ ...state, folders: state.folders.map((f) => (f.id === id ? { ...f, name, updatedAt: now() } : f)) })
}

/** Löscht den Ordner samt Unterordnern; enthaltene Notizen landen im Papierkorb. */
export function deleteFolder(id: string) {
  const ids = new Set([id])
  let grew = true
  while (grew) {
    grew = false
    for (const f of state.folders) if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) (ids.add(f.id), (grew = true))
  }
  const t = now()
  setState({
    ...state,
    folders: state.folders.filter((f) => !ids.has(f.id)),
    notes: state.notes.map((n) =>
      n.folderId && ids.has(n.folderId) ? { ...n, folderId: null, deletedAt: n.deletedAt ?? t, updatedAt: t } : n,
    ),
    tombstones: [...state.tombstones, ...[...ids].map((fid) => ({ id: fid, kind: 'folder' as const, deletedAt: t }))],
  })
}

/* ---------------- Backup ---------------- */

export function downloadBackup() {
  const blob = new Blob([JSON.stringify({ ...state, lastSync: null, lastPush: null }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `ucontroll-backup-${now().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Fügt ein Backup hinzu; bei gleicher ID gewinnt die neuere Version. */
export function importBackup(data: AppData) {
  if (!data || data.version !== 1 || !Array.isArray(data.notes)) throw new Error('Keine gültige U+Controll-Sicherung')
  const merge = <T extends { id: string; updatedAt: string }>(a: T[], b: T[]) => {
    const m = new Map(a.map((x) => [x.id, x]))
    for (const x of b) {
      const cur = m.get(x.id)
      if (!cur || cur.updatedAt < x.updatedAt) m.set(x.id, { ...x, updatedAt: now() })
    }
    return [...m.values()]
  }
  setState({ ...state, folders: merge(state.folders, data.folders ?? []), notes: merge(state.notes, data.notes) })
}

/* ---------------- Hilfen ---------------- */

/** Reiner Text einer Notiz, z. B. für Suche und Wortzählung. */
export function plainText(c: JSONContent | undefined): string {
  if (!c) return ''
  if (c.type === 'text') return c.text ?? ''
  if (c.type === 'mathBlock') return ` ${c.attrs?.latex ?? ''} `
  if (c.type === 'tKonto') return ` ${c.attrs?.name ?? ''} `
  if (c.type === 'buchungssatz')
    return ` ${c.attrs?.text ?? ''} ` + ((c.attrs?.lines ?? []) as { konto: string }[]).map((l) => l.konto).join(' ') + ' '
  if (c.type === 'sheet')
    return ` ${c.attrs?.title ?? ''} ` + Object.values((c.attrs?.cells ?? {}) as Record<string, string>).filter((v) => !v.startsWith('=') || /^=\s/.test(v)).join(' ') + '\n'
  if (c.type === 'merke' && c.attrs?.titel) return ` ${c.attrs.titel}: ` + (c.content ?? []).map(plainText).join('')
  const inner = (c.content ?? []).map(plainText).join(c.type === 'doc' ? '\n' : '')
  return ['paragraph', 'heading', 'listItem'].includes(c.type ?? '') ? inner + '\n' : inner
}

export function wordCount(c: JSONContent) {
  return plainText(c).split(/\s+/).filter(Boolean).length
}
