import { useMemo, useState } from 'react'
import { FORMELN } from '../data/formeln'
import { LEHRPLAN, formel, h2, p } from '../data/lehrplan'
import { renderTex } from '../editor/MathBlock'
import { appendToNote, createFolder, createNote, emptyTrash, plainText, purgeNote, restoreNote, useStore } from '../store'
import type { Note, View } from '../types'
import { Icon } from './Icon'

const short = new Intl.DateTimeFormat('de-AT', { day: 'numeric', month: 'short', year: 'numeric' })

function Header({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="view-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {children}
    </header>
  )
}

function NoteCard({ n, open, folderName }: { n: Note; open: () => void; folderName?: string }) {
  const preview = plainText(n.content).replace(/\s+/g, ' ').trim().slice(0, 140)
  return (
    <button className="card note-card" onClick={open}>
      <div className="card-top">
        <strong>{n.title || 'Ohne Titel'}</strong>
        {n.favorite && <Icon name="star" size={13} filled />}
      </div>
      <p>{preview || 'Leere Notiz'}</p>
      <div className="card-foot">
        {folderName && <span className="chip small">{folderName}</span>}
        {n.tags.slice(0, 3).map((t) => (
          <span key={t} className="chip small tag">
            {t}
          </span>
        ))}
        <span className="date">{short.format(new Date(n.updatedAt))}</span>
      </div>
    </button>
  )
}

export function NoteListView({ view, setView }: { view: View; setView: (v: View) => void }) {
  const notes = useStore((s) => s.notes)
  const folders = useStore((s) => s.folders)
  const fname = (id: string | null) => folders.find((f) => f.id === id)?.name

  let list: Note[]
  let title: string
  let sub: string | undefined
  if (view.kind === 'favorites') {
    list = notes.filter((n) => !n.deletedAt && n.favorite)
    title = 'Favoriten'
  } else if (view.kind === 'folder') {
    const ids = new Set([view.id])
    for (let grew = true; grew; ) {
      grew = false
      for (const f of folders) if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) (ids.add(f.id), (grew = true))
    }
    list = notes.filter((n) => !n.deletedAt && n.folderId && ids.has(n.folderId))
    title = fname(view.id) ?? 'Ordner'
  } else if (view.kind === 'trash') {
    list = notes.filter((n) => n.deletedAt)
    title = 'Papierkorb'
    sub = 'Gelöschte Notizen bleiben hier, bis du den Papierkorb leerst.'
  } else {
    list = notes.filter((n) => !n.deletedAt)
    title = 'Alle Notizen'
  }
  list = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  return (
    <main id="main-content" className="view">
      <Header title={title} sub={sub ?? `${list.length} ${list.length === 1 ? 'Notiz' : 'Notizen'}`}>
        {view.kind === 'trash' ? (
          list.length > 0 && (
            <button className="btn danger" onClick={() => confirm('Alle Notizen im Papierkorb endgültig löschen?') && emptyTrash()}>
              <Icon name="trash" /> Papierkorb leeren
            </button>
          )
        ) : (
          <button
            className="btn primary"
            onClick={() => setView({ kind: 'note', id: createNote({ folderId: view.kind === 'folder' ? view.id : null }).id })}
          >
            <Icon name="plus" /> Neue Notiz
          </button>
        )}
      </Header>
      {list.length === 0 ? (
        <div className="empty">
          {view.kind === 'favorites'
            ? 'Markiere Notizen mit dem Stern, um sie hier zu sammeln.'
            : view.kind === 'trash'
              ? 'Der Papierkorb ist leer.'
              : 'Hier ist noch nichts. Leg eine neue Notiz an oder starte mit einer Vorlage aus dem Lehrplan.'}
        </div>
      ) : view.kind === 'trash' ? (
        <ul className="trash-list">
          {list.map((n) => (
            <li key={n.id}>
              <button className="link" onClick={() => setView({ kind: 'note', id: n.id })}>
                {n.title || 'Ohne Titel'}
              </button>
              <span className="date">gelöscht am {short.format(new Date(n.deletedAt!))}</span>
              <button className="btn small" onClick={() => restoreNote(n.id)}>
                <Icon name="restore" size={14} /> Wiederherstellen
              </button>
              <button className="btn small danger" onClick={() => confirm('Endgültig löschen?') && purgeNote(n.id)}>
                Endgültig löschen
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid">
          {list.map((n) => (
            <NoteCard key={n.id} n={n} folderName={view.kind === 'folder' ? undefined : fname(n.folderId)} open={() => setView({ kind: 'note', id: n.id })} />
          ))}
        </div>
      )}
    </main>
  )
}

/** Verkleinert eine gerenderte Formel, bis sie in ihre Karte passt. */
function fitWidth(el: HTMLElement | null) {
  if (!el) return
  requestAnimationFrame(() => {
    let size = 11
    el.style.fontSize = ''
    while (el.scrollWidth > el.clientWidth + 1 && size > 6.5) {
      size -= 0.5
      el.style.fontSize = `${size}px`
    }
  })
}

function JgFilter({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="seg" role="group" aria-label="Jahrgang filtern">
      {[0, 1, 2, 3, 4, 5].map((j) => (
        <button key={j} className={value === j ? 'on' : ''} aria-pressed={value === j} onClick={() => onChange(j)}>
          {j === 0 ? 'Alle' : `${j}.`}
        </button>
      ))}
    </div>
  )
}

export function FormelnView({ lastNoteId, setView }: { lastNoteId: string | null; setView: (v: View) => void }) {
  const notes = useStore((s) => s.notes)
  const [q, setQ] = useState('')
  const [jg, setJg] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const target = notes.find((n) => n.id === lastNoteId && !n.deletedAt)

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return FORMELN.filter((f) => (!jg || f.jahrgang === jg) && (!s || `${f.title} ${f.desc} ${f.latex}`.toLowerCase().includes(s)))
  }, [q, jg])

  const insert = (latex: string, title: string) => {
    if (target) {
      appendToNote(target.id, [formel(latex)])
      setFlash(`„${title}“ wurde in „${target.title || 'Ohne Titel'}“ eingefügt.`)
    } else {
      const n = createNote({ title, content: { type: 'doc', content: [formel(latex), p()] } })
      setView({ kind: 'note', id: n.id })
    }
  }

  return (
    <main id="main-content" className="view">
      <Header title="Formelsammlung" sub={`${FORMELN.length} Formeln und Kennzahlen`} />
      <div className="filter-row">
        <input className="search-input" placeholder="Formeln durchsuchen" value={q} onChange={(e) => setQ(e.target.value)} />
        <JgFilter value={jg} onChange={setJg} />
      </div>
      <p className="hint-line" aria-live="polite">
        {flash ??
          (target ? (
            <>
              Ein Klick fügt die Formel am Ende von „{target.title || 'Ohne Titel'}“ ein.{' '}
              <button className="link" onClick={() => setView({ kind: 'note', id: target.id })}>
                Zur Notiz
              </button>
            </>
          ) : (
            'Ein Klick legt eine neue Notiz mit der Formel an.'
          ))}
      </p>
      <div className="grid formeln">
        {list.map((f) => (
          <button key={f.id} className="card formel-card" onClick={() => insert(f.latex, f.title)} title="In Notiz einfügen">
            <span className="jg-badge">{f.jahrgang}. Jahrgang</span>
            <span className="formel-tex" ref={fitWidth} dangerouslySetInnerHTML={{ __html: renderTex(f.latex) }} />
            <strong>{f.title}</strong>
            <small>{f.desc}</small>
            <span className="card-plus" aria-hidden="true">
              <Icon name="plus" size={14} />
            </span>
          </button>
        ))}
        {!list.length && <div className="empty">Keine Formel gefunden.</div>}
      </div>
    </main>
  )
}

export function LehrplanView({ setView }: { setView: (v: View) => void }) {
  const folders = useStore((s) => s.folders)
  const [q, setQ] = useState('')
  const [jg, setJg] = useState(0)
  const s = q.trim().toLowerCase()

  const use = (nr: number, title: string, body: () => ReturnType<typeof h2>[]) => {
    let folder = folders.find((f) => !f.parentId && f.name === `${nr}. Jahrgang`)
    if (!folder) folder = createFolder(`${nr}. Jahrgang`)
    const n = createNote({ title, folderId: folder.id, tags: [], content: { type: 'doc', content: body() } })
    setView({ kind: 'note', id: n.id })
  }

  return (
    <main id="main-content" className="view">
      <Header title="Lehrplan & Vorlagen" sub="Unternehmensrechnung und Controlling · 1. bis 5. Jahrgang" />
      <div className="filter-row">
        <input className="search-input" placeholder="Themen durchsuchen" value={q} onChange={(e) => setQ(e.target.value)} />
        <JgFilter value={jg} onChange={setJg} />
      </div>
      <p className="hint-line">
        Wähle ein Thema – U+Controll legt eine Notiz mit Gliederung an: Buchungssätze, Rechenblätter mit Excel-Formeln, Merk- und Definitionskästen,
        Aufgaben und Lösungen.
      </p>
      {LEHRPLAN.filter((j) => !jg || j.nr === jg).map((j) => {
        const themen = j.themen.filter((t) => !s || t.title.toLowerCase().includes(s))
        if (!themen.length) return null
        const sems = [...new Set(themen.map((t) => t.sem))]
        return (
          <section key={j.nr} className="jg-section">
            <div className="jg-head">
              <span className="jg-num">{j.nr}</span>
              <div>
                <h2>{j.nr}. Jahrgang</h2>
                <small>{j.themen.length} Themen</small>
              </div>
            </div>
            {sems.map((sem) => (
              <div key={sem} className="sem-group">
                <div className="sem-label">{sem}. Semester</div>
                <div className="topic-list">
                  {themen
                    .filter((t) => t.sem === sem)
                    .map((t) => (
                      <button key={t.id} className="topic" onClick={() => use(j.nr, t.title, t.body)}>
                        <span>{t.title}</span>
                        <Icon name="plus" size={14} />
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </section>
        )
      })}
      <p className="footnote">
        Gliederung nach dem Lehrplan der Handelsakademie, Pflichtgegenstand Unternehmensrechnung (BGBl. Nr. 895/1994 idF BGBl. II Nr. 250/2021, Anlage
        A1). Gesetzliche Sätze und Grenzen in den Rechenblättern sind Beispielwerte – trage die aktuellen Werte aus dem Unterricht ein. Schulautonome
        Schwerpunkte können abweichen.
      </p>
    </main>
  )
}
