import { useState } from 'react'
import { cloudAvailable, useCloud } from '../cloud'
import { createFolder, createNote, deleteFolder, renameFolder, useStore } from '../store'
import type { Folder, View } from '../types'
import { Icon, type IconName } from './Icon'

interface Props {
  view: View
  setView: (v: View) => void
  onSearch: () => void
  onCloud: () => void
  onCollapse: () => void
  theme: 'light' | 'dark'
  toggleTheme: () => void
}

export function Sidebar({ view, setView, onSearch, onCloud, onCollapse, theme, toggleTheme }: Props) {
  const notes = useStore((s) => s.notes)
  const folders = useStore((s) => s.folders)
  const cloud = useCloud()
  const [open, setOpen] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem('ucontroll:open') || '{}'))
  const [renaming, setRenaming] = useState<string | null>(null)

  const live = notes.filter((n) => !n.deletedAt)
  const trashCount = notes.length - live.length
  const toggle = (id: string, v?: boolean) => {
    const next = { ...open, [id]: v ?? !open[id] }
    setOpen(next)
    localStorage.setItem('ucontroll:open', JSON.stringify(next))
  }

  const nav = (label: string, icon: IconName, v: View, count?: number) => {
    const active = view.kind === v.kind
    return (
      <button className={`nav-item ${active ? 'active' : ''}`} onClick={() => setView(v)} aria-current={active ? 'page' : undefined}>
        <Icon name={icon} />
        <span className="nav-label">{label}</span>
        {count !== undefined && <span className="count">{count}</span>}
      </button>
    )
  }

  const newNote = (folderId: string | null) => {
    const n = createNote({ folderId })
    if (folderId) toggle(folderId, true)
    setView({ kind: 'note', id: n.id })
  }

  const renderFolder = (f: Folder, depth: number) => {
    const children = folders.filter((c) => c.parentId === f.id).sort((a, b) => a.position - b.position)
    const fNotes = live.filter((n) => n.folderId === f.id).sort((a, b) => a.title.localeCompare(b.title, 'de'))
    const isOpen = !!open[f.id]
    return (
      <li key={f.id}>
        <div
          className={`tree-row folder-row ${view.kind === 'folder' && view.id === f.id ? 'active' : ''}`}
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          <button className={`chev ${isOpen ? 'open' : ''}`} aria-label={isOpen ? 'Zuklappen' : 'Aufklappen'} onClick={() => toggle(f.id)}>
            <Icon name="chevron" size={14} />
          </button>
          {renaming === f.id ? (
            <input
              className="rename"
              autoFocus
              defaultValue={f.name}
              onBlur={(e) => (e.target.value.trim() && renameFolder(f.id, e.target.value.trim()), setRenaming(null))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                if (e.key === 'Escape') setRenaming(null)
              }}
            />
          ) : (
            <button
              className="tree-label"
              onClick={() => (setView({ kind: 'folder', id: f.id }), toggle(f.id, true))}
              onDoubleClick={() => setRenaming(f.id)}
            >
              <Icon name="folder" size={15} />
              <span>{f.name}</span>
            </button>
          )}
          <span className="count">{fNotes.length || ''}</span>
          <span className="row-actions">
            <button title="Neue Notiz in diesem Ordner" onClick={() => newNote(f.id)}>
              <Icon name="plus" size={14} />
            </button>
            <button title="Unterordner" onClick={() => (createFolder('Neuer Ordner', f.id), toggle(f.id, true))}>
              <Icon name="folderPlus" size={14} />
            </button>
            <button title="Umbenennen" onClick={() => setRenaming(f.id)}>
              <Icon name="edit" size={14} />
            </button>
            <button
              title="Ordner löschen"
              onClick={() =>
                confirm(`Ordner „${f.name}“ löschen? Enthaltene Notizen kommen in den Papierkorb.`) && deleteFolder(f.id)
              }
            >
              <Icon name="trash" size={14} />
            </button>
          </span>
        </div>
        {isOpen && (
          <ul>
            {children.map((c) => renderFolder(c, depth + 1))}
            {fNotes.map((n) => (
              <li key={n.id}>
                <button
                  className={`tree-row note-row ${view.kind === 'note' && view.id === n.id ? 'active' : ''}`}
                  style={{ paddingLeft: 30 + depth * 14 }}
                  onClick={() => setView({ kind: 'note', id: n.id })}
                >
                  <span className="note-name">{n.title || 'Ohne Titel'}</span>
                  {n.favorite && <Icon name="star" size={12} filled />}
                </button>
              </li>
            ))}
            {!children.length && !fNotes.length && (
              <li className="tree-empty" style={{ paddingLeft: 30 + depth * 14 }}>
                Noch leer
              </li>
            )}
          </ul>
        )}
      </li>
    )
  }

  const loose = live.filter((n) => !n.folderId)

  return (
    <aside className="sidebar" aria-label="Navigation">
      <div className="brand-row">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            U<b>+</b>
          </span>
          <span className="brand-name">U+Controll</span>
        </div>
        <button className="icon-btn" title="Neue Notiz" onClick={() => newNote(null)}>
          <Icon name="newNote" />
        </button>
        <button className="icon-btn" title="Seitenleiste ausblenden" onClick={onCollapse}>
          <Icon name="sidebar" />
        </button>
      </div>

      <button className="search-btn" onClick={onSearch}>
        <Icon name="search" />
        <span>Suchen</span>
        <kbd>Strg+K</kbd>
      </button>

      <nav className="nav">
        {nav('Alle Notizen', 'notes', { kind: 'all' }, live.length)}
        {nav('Favoriten', 'star', { kind: 'favorites' }, live.filter((n) => n.favorite).length)}
        {nav('Formelsammlung', 'book', { kind: 'formeln' })}
        {nav('Lehrplan & Vorlagen', 'map', { kind: 'lehrplan' })}
      </nav>

      <div className="section-head">
        <span>Ordner</span>
        <button className="icon-btn small" title="Neuer Ordner" onClick={() => setRenaming(createFolder('Neuer Ordner').id)}>
          <Icon name="folderPlus" size={14} />
        </button>
      </div>
      <ul className="tree">
        {folders
          .filter((f) => !f.parentId)
          .sort((a, b) => a.position - b.position)
          .map((f) => renderFolder(f, 0))}
        {loose.map((n) => (
          <li key={n.id}>
            <button
              className={`tree-row note-row ${view.kind === 'note' && view.id === n.id ? 'active' : ''}`}
              style={{ paddingLeft: 12 }}
              onClick={() => setView({ kind: 'note', id: n.id })}
            >
              <Icon name="notes" size={14} />
              <span className="note-name">{n.title || 'Ohne Titel'}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="sidebar-foot">
        {nav('Papierkorb', 'trash', { kind: 'trash' }, trashCount || undefined)}
        <div className="account-row">
          <button className="account" onClick={onCloud}>
            <Icon name={cloud.session ? 'cloud' : 'device'} />
            <span className="acc-text">
              <strong>{cloud.session ? (cloud.syncing ? 'Synchronisiert …' : 'In der Cloud') : 'Auf diesem Gerät'}</strong>
              <small>
                {cloud.session
                  ? cloud.error
                    ? 'Sync-Fehler – Details'
                    : (cloud.session.user.email ?? '')
                  : cloudAvailable
                    ? 'In der Cloud sichern'
                    : 'Backup & Import'}
              </small>
            </span>
            {cloud.error && <span className="dot-err" aria-label="Fehler" />}
          </button>
          <button className="icon-btn" title={theme === 'dark' ? 'Helles Design' : 'Dunkles Design'} onClick={toggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </aside>
  )
}
