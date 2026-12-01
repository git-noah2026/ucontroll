import { useCallback, useEffect, useState } from 'react'
import { useCloud } from './cloud'
import { CloudDialog, SearchDialog } from './components/Dialogs'
import { Icon } from './components/Icon'
import { NoteView } from './components/NoteView'
import { Sidebar } from './components/Sidebar'
import { FormelnView, LehrplanView, NoteListView } from './components/Views'
import { KontenDatalist } from './editor/inputs'
import { useStore } from './store'
import type { View } from './types'

const VIEW_KEY = 'ucontroll:view'
const THEME_KEY = 'ucontroll:theme'

function initialView(): View {
  try {
    const v = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null')
    if (v?.kind) return v
  } catch {
    /* egal */
  }
  return { kind: 'note', id: 'willkommen' }
}

export default function App() {
  const notes = useStore((s) => s.notes)
  const cloud = useCloud()
  const [view, setViewState] = useState<View>(initialView)
  const [lastNoteId, setLastNoteId] = useState<string | null>(view.kind === 'note' ? view.id : null)
  const [search, setSearch] = useState(false)
  const [cloudOpen, setCloudOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 860)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (document.documentElement.dataset.theme as 'light' | 'dark') || 'dark')

  const setView = useCallback((v: View) => {
    setViewState(v)
    localStorage.setItem(VIEW_KEY, JSON.stringify(v))
    if (v.kind === 'note') setLastNoteId(v.id)
    if (window.innerWidth < 860) setCollapsed(true)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch((s) => !s)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  useEffect(() => {
    if (cloud.recovery) setCloudOpen(true)
  }, [cloud.recovery])

  const note = view.kind === 'note' ? notes.find((n) => n.id === view.id) : undefined
  const title = note ? note.title || 'Ohne Titel' : null
  useEffect(() => {
    document.title = title ? `${title} – U+Controll` : 'U+Controll'
  }, [title])

  let main: React.ReactNode
  if (view.kind === 'note') {
    main = note ? (
      <NoteView key={note.id} note={note} onClose={() => setView({ kind: 'all' })} />
    ) : (
      <NoteListView view={{ kind: 'all' }} setView={setView} />
    )
  } else if (view.kind === 'formeln') main = <FormelnView lastNoteId={lastNoteId} setView={setView} />
  else if (view.kind === 'lehrplan') main = <LehrplanView setView={setView} />
  else main = <NoteListView view={view} setView={setView} />

  return (
    <div className={`app ${collapsed ? 'collapsed' : ''}`}>
      <a href="#main-content" className="skip">
        Zum Inhalt springen
      </a>
      <Sidebar
        view={view}
        setView={setView}
        onSearch={() => setSearch(true)}
        onCloud={() => setCloudOpen(true)}
        onCollapse={() => setCollapsed(true)}
        theme={theme}
        toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
      {!collapsed && <div className="scrim" onClick={() => setCollapsed(true)} />}
      <div className="main">
        {collapsed && (
          <button className="icon-btn expand" title="Seitenleiste einblenden" onClick={() => setCollapsed(false)}>
            <Icon name="sidebar" />
          </button>
        )}
        {main}
      </div>
      {search && <SearchDialog onClose={() => setSearch(false)} setView={setView} />}
      {cloudOpen && <CloudDialog onClose={() => setCloudOpen(false)} />}
      <KontenDatalist />
    </div>
  )
}
