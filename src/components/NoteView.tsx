import { EditorContent, useEditor } from '@tiptap/react'
import { useEffect, useRef, useState } from 'react'
import { extensions } from '../editor/extensions'
import { Toolbar } from '../editor/Toolbar'
import { restoreNote, toggleFavorite, trashNote, updateNote, useStore, wordCount, purgeNote } from '../store'
import type { Note } from '../types'
import { Icon } from './Icon'

const dateFmt = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function NoteView({ note, onClose }: { note: Note; onClose: () => void }) {
  const folders = useStore((s) => s.folders)
  const [saved, setSaved] = useState(true)
  const [tagDraft, setTagDraft] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const lastSaved = useRef(note.content)
  const timer = useRef<number | undefined>(undefined)
  const trashed = !!note.deletedAt

  const editor = useEditor(
    {
      extensions,
      content: note.content,
      editable: !trashed,
      shouldRerenderOnTransaction: true,
      editorProps: { attributes: { class: 'prose', 'aria-label': 'Notizinhalt' } },
      onUpdate: ({ editor }) => {
        setSaved(false)
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
          const json = editor.getJSON()
          lastSaved.current = json
          updateNote(note.id, { content: json })
          setSaved(true)
        }, 400)
      },
    },
    [note.id],
  )

  // Ungespeichertes beim Verlassen sichern
  useEffect(
    () => () => {
      if (timer.current && editor && !editor.isDestroyed) {
        clearTimeout(timer.current)
        updateNote(note.id, { content: editor.getJSON() })
      }
    },
    [editor, note.id],
  )

  // Änderungen von außen übernehmen (Cloud-Sync, Formelsammlung, anderer Tab)
  useEffect(() => {
    if (!editor || editor.isDestroyed || note.content === lastSaved.current) return
    if (JSON.stringify(note.content) !== JSON.stringify(editor.getJSON())) {
      editor.commands.setContent(note.content, { emitUpdate: false })
    }
    lastSaved.current = note.content
  }, [editor, note.content])

  useEffect(() => {
    editor?.setEditable(!trashed)
  }, [editor, trashed])

  const folder = folders.find((f) => f.id === note.folderId)
  const addTag = () => {
    const t = (tagDraft ?? '').trim()
    if (t && !note.tags.includes(t)) updateNote(note.id, { tags: [...note.tags, t] })
    setTagDraft(null)
  }

  return (
    <div className="note-view">
      <div className="note-topbar">
        <Toolbar editor={trashed ? null : editor} />
        <div className="note-actions">
          <span className={`save-state ${saved ? '' : 'pending'}`}>{saved ? 'Gespeichert' : 'Speichert …'}</span>
          <button
            className={`icon-btn ${note.favorite ? 'fav' : ''}`}
            title={note.favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten'}
            aria-pressed={note.favorite}
            onClick={() => toggleFavorite(note.id)}
          >
            <Icon name="star" filled={note.favorite} />
          </button>
          <div className="menu-wrap">
            <button className="icon-btn" title="Weitere Aktionen" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <Icon name="more" />
            </button>
            {menu && (
              <div className="menu" role="menu" onMouseLeave={() => setMenu(false)}>
                <label className="menu-item">
                  <Icon name="folder" />
                  <select
                    value={note.folderId ?? ''}
                    onChange={(e) => (updateNote(note.id, { folderId: e.target.value || null }), setMenu(false))}
                  >
                    <option value="">Kein Ordner</option>
                    {folders
                      .slice()
                      .sort((a, b) => a.position - b.position)
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.parentId ? '↳ ' : ''}
                          {f.name}
                        </option>
                      ))}
                  </select>
                </label>
                <button className="menu-item" onClick={() => (window.print(), setMenu(false))}>
                  <Icon name="print" /> Drucken / als PDF
                </button>
                {trashed ? (
                  <button className="menu-item danger" onClick={() => (purgeNote(note.id), onClose())}>
                    <Icon name="trash" /> Endgültig löschen
                  </button>
                ) : (
                  <button className="menu-item danger" onClick={() => (trashNote(note.id), onClose())}>
                    <Icon name="trash" /> In den Papierkorb
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <main id="main-content" className="note-scroll">
        <article className="note-page">
          {trashed && (
            <div className="trash-banner">
              Diese Notiz liegt im Papierkorb.
              <button onClick={() => restoreNote(note.id)}>
                <Icon name="restore" /> Wiederherstellen
              </button>
            </div>
          )}
          <div className="note-meta">
            {dateFmt.format(new Date(note.updatedAt))} · {wordCount(note.content)} Wörter
          </div>
          <textarea
            className="note-title"
            rows={1}
            placeholder="Titel"
            value={note.title}
            disabled={trashed}
            onChange={(e) => updateNote(note.id, { title: e.target.value.replace(/\n/g, '') })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                editor?.commands.focus('start')
              }
            }}
            ref={(el) => {
              if (el) {
                el.style.height = 'auto'
                el.style.height = el.scrollHeight + 'px'
              }
            }}
          />
          <div className="chips">
            {folder && (
              <span className="chip folder-chip">
                <Icon name="folder" size={13} /> {folder.name}
              </span>
            )}
            {note.tags.map((t) => (
              <span key={t} className="chip tag">
                {t}
                {!trashed && (
                  <button aria-label={`Schlagwort ${t} entfernen`} onClick={() => updateNote(note.id, { tags: note.tags.filter((x) => x !== t) })}>
                    ×
                  </button>
                )}
              </span>
            ))}
            {!trashed &&
              (tagDraft === null ? (
                <button className="chip add" onClick={() => setTagDraft('')}>
                  + Schlagwort
                </button>
              ) : (
                <input
                  className="chip-input"
                  autoFocus
                  value={tagDraft}
                  placeholder="z. B. Prüfung"
                  onChange={(e) => setTagDraft(e.target.value)}
                  onBlur={addTag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addTag()
                    if (e.key === 'Escape') setTagDraft(null)
                  }}
                />
              ))}
          </div>
          <EditorContent editor={editor} />
        </article>
      </main>
    </div>
  )
}
