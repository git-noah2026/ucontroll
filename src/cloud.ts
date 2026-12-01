import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { getState, onLocalChange, setState } from './store'
import type { Folder, Note } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
export const cloudAvailable = !!supabase

/* ---------------- Status für die Oberfläche ---------------- */

export interface CloudStatus {
  session: Session | null
  syncing: boolean
  error: string | null
  lastSync: string | null
  /** Über den Link „Passwort zurücksetzen“ angekommen */
  recovery: boolean
}

let status: CloudStatus = { session: null, syncing: false, error: null, lastSync: null, recovery: false }
const listeners = new Set<() => void>()
const setStatus = (patch: Partial<CloudStatus>) => {
  status = { ...status, ...patch }
  listeners.forEach((l) => l())
}
export const useCloud = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status,
  )

/* ---------------- Zuordnung lokal ⇄ Datenbank ---------------- */

/** Postgres liefert "+00:00" und Mikrosekunden – auf das JS-Format vereinheitlichen. */
const norm = (t: string) => new Date(t).toISOString()

interface NoteRow {
  id: string
  title: string
  folder_id: string | null
  content: Note['content'] | null
  tags: string[]
  favorite: boolean
  deleted_at: string | null
  purged: boolean
  created_at: string
  updated_at: string
}
interface FolderRow {
  id: string
  name: string
  parent_id: string | null
  position: number
  purged: boolean
  created_at: string
  updated_at: string
}

const noteToRow = (n: Note): NoteRow => ({
  id: n.id,
  title: n.title,
  folder_id: n.folderId,
  content: n.content,
  tags: n.tags,
  favorite: n.favorite,
  deleted_at: n.deletedAt,
  purged: false,
  created_at: n.createdAt,
  updated_at: n.updatedAt,
})
const rowToNote = (r: NoteRow): Note => ({
  id: r.id,
  title: r.title,
  folderId: r.folder_id,
  content: r.content ?? { type: 'doc', content: [] },
  tags: r.tags ?? [],
  favorite: r.favorite,
  deletedAt: r.deleted_at && norm(r.deleted_at),
  createdAt: norm(r.created_at),
  updatedAt: norm(r.updated_at),
})
const folderToRow = (f: Folder): FolderRow => ({
  id: f.id,
  name: f.name,
  parent_id: f.parentId,
  position: f.position,
  purged: false,
  created_at: f.createdAt,
  updated_at: f.updatedAt,
})
const rowToFolder = (r: FolderRow): Folder => ({
  id: r.id,
  name: r.name,
  parentId: r.parent_id,
  position: r.position,
  createdAt: norm(r.created_at),
  updatedAt: norm(r.updated_at),
})

/* ---------------- Synchronisation ---------------- */

let running: Promise<void> | null = null
let again = false

/** Zweiwege-Sync: neuere Version gewinnt (pro Notiz / Ordner). */
export function sync(): Promise<void> {
  if (!supabase || !status.session) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = doSync()
    .catch((e: unknown) => setStatus({ error: e instanceof Error ? e.message : String(e) }))
    .finally(() => {
      running = null
      setStatus({ syncing: false })
      if (again) {
        again = false
        void sync()
      }
    })
  return running
}

async function doSync() {
  const sb = supabase!
  setStatus({ syncing: true, error: null })
  const { lastSync: since, lastPush } = getState()
  const pushStarted = new Date().toISOString()
  let cursor = since

  // 1. Holen, was sich in der Cloud geändert hat (Cursor = Serverzeit, nicht die Uhr des Geräts)
  let nq = sb.from('notes').select('*')
  let fq = sb.from('folders').select('*')
  if (since) {
    // kleine Überlappung, falls Schreibvorgänge knapp vor dem Cursor erst später sichtbar wurden
    const from = new Date(new Date(since).getTime() - 10_000).toISOString()
    nq = nq.gt('server_updated_at', from)
    fq = fq.gt('server_updated_at', from)
  }
  const [{ data: nRows, error: nErr }, { data: fRows, error: fErr }] = await Promise.all([nq, fq])
  if (nErr) throw nErr
  if (fErr) throw fErr
  const bump = (rows: { server_updated_at?: string }[] | null) => {
    for (const r of rows ?? []) {
      if (!r.server_updated_at) continue
      const t = norm(r.server_updated_at)
      if (!cursor || t > cursor) cursor = t
    }
  }
  bump(nRows)
  bump(fRows)

  // 2. Zusammenführen
  const s = getState()
  const notes = new Map(s.notes.map((n) => [n.id, n]))
  const folders = new Map(s.folders.map((f) => [f.id, f]))
  const pulled = new Set<string>()
  for (const r of (nRows ?? []) as NoteRow[]) {
    const local = notes.get(r.id)
    const ru = norm(r.updated_at)
    if (local && local.updatedAt >= ru) {
      if (local.updatedAt === ru) pulled.add(r.id)
      continue
    }
    pulled.add(r.id)
    if (r.purged) notes.delete(r.id)
    else notes.set(r.id, rowToNote(r))
  }
  for (const r of (fRows ?? []) as FolderRow[]) {
    const local = folders.get(r.id)
    const ru = norm(r.updated_at)
    if (local && local.updatedAt >= ru) {
      if (local.updatedAt === ru) pulled.add(r.id)
      continue
    }
    pulled.add(r.id)
    if (r.purged) folders.delete(r.id)
    else folders.set(r.id, rowToFolder(r))
  }

  // 3. Lokale Änderungen hochladen
  const changed = <T extends { id: string; updatedAt: string }>(xs: T[]) =>
    xs.filter((x) => !pulled.has(x.id) && (!since || !lastPush || x.updatedAt > lastPush))
  const upNotes = changed([...notes.values()]).map(noteToRow)
  const upFolders = changed([...folders.values()]).map(folderToRow)
  const dead = s.tombstones
  const t = new Date().toISOString()
  for (const d of dead) {
    if (d.kind === 'note')
      upNotes.push({ id: d.id, title: '', folder_id: null, content: null, tags: [], favorite: false, deleted_at: t, purged: true, created_at: t, updated_at: d.deletedAt })
    else upFolders.push({ id: d.id, name: '', parent_id: null, position: 0, purged: true, created_at: t, updated_at: d.deletedAt })
  }
  if (upFolders.length) {
    const { error } = await sb.from('folders').upsert(upFolders, { onConflict: 'user_id,id' })
    if (error) throw error
  }
  if (upNotes.length) {
    const { error } = await sb.from('notes').upsert(upNotes, { onConflict: 'user_id,id' })
    if (error) throw error
  }

  // 4. Speichern – nur wenn sich zwischenzeitlich lokal nichts geändert hat, sonst nächste Runde
  const cur = getState()
  const mergedNotes = cur === s ? [...notes.values()] : mergeLocal(cur.notes, [...notes.values()], s.notes)
  const mergedFolders = cur === s ? [...folders.values()] : mergeLocal(cur.folders, [...folders.values()], s.folders)
  setState(
    {
      ...cur,
      notes: mergedNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      folders: mergedFolders,
      tombstones: cur.tombstones.filter((x) => !dead.includes(x)),
      lastSync: cursor,
      lastPush: pushStarted,
    },
    false,
  )
  if (cur !== s) again = true
  setStatus({ lastSync: new Date().toISOString() })
}

/** Während des Syncs lokal geänderte Einträge behalten, den Rest aus dem Sync übernehmen. */
function mergeLocal<T extends { id: string; updatedAt: string }>(current: T[], synced: T[], before: T[]): T[] {
  const prev = new Map(before.map((x) => [x.id, x]))
  const out = new Map(synced.map((x) => [x.id, x]))
  for (const x of current) {
    const p = prev.get(x.id)
    if (!p || p !== x) out.set(x.id, x)
  }
  const removed = new Set(before.filter((b) => !current.some((c) => c.id === b.id)).map((b) => b.id))
  for (const id of removed) out.delete(id)
  return [...out.values()]
}

/* ---------------- Auth ---------------- */

let debounce: number | undefined
if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    setStatus({ session: data.session })
    if (data.session) void sync()
  })
  supabase.auth.onAuthStateChange((event, session) => {
    const wasIn = !!status.session
    setStatus({ session, ...(event === 'PASSWORD_RECOVERY' ? { recovery: true } : {}) })
    if (session && !wasIn) void sync()
  })
  onLocalChange(() => {
    clearTimeout(debounce)
    debounce = window.setTimeout(() => void sync(), 1500)
  })
  window.addEventListener('focus', () => void sync())
  window.addEventListener('online', () => void sync())
  window.setInterval(() => void sync(), 60_000)
}

const redirect = () => window.location.origin + window.location.pathname

export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: redirect() } })
  if (error) throw error
  return { needsConfirmation: !data.session }
}

export async function resetPassword(email: string) {
  const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: redirect() })
  if (error) throw error
}

export async function updatePassword(password: string) {
  const { error } = await supabase!.auth.updateUser({ password })
  if (error) throw error
  setStatus({ recovery: false })
}

export async function signOut() {
  await supabase!.auth.signOut()
  setState({ ...getState(), lastSync: null, lastPush: null }, false)
  setStatus({ lastSync: null })
}
