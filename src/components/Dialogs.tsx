import { useEffect, useMemo, useRef, useState } from 'react'
import { cloudAvailable, resetPassword, signIn, signOut, signUp, sync, updatePassword, useCloud } from '../cloud'
import { FORMELN } from '../data/formeln'
import { downloadBackup, importBackup, plainText, useStore } from '../store'
import type { View } from '../types'
import { Icon } from './Icon'

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Schließen" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function SearchDialog({ onClose, setView }: { onClose: () => void; setView: (v: View) => void }) {
  const notes = useStore((s) => s.notes)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const live = notes.filter((n) => !n.deletedAt)
    type R = { key: string; title: string; snippet: string; go: () => void; kind: 'note' | 'formel' }
    const out: R[] = []
    for (const n of live) {
      const body = plainText(n.content).replace(/\s+/g, ' ')
      const hay = `${n.title} ${n.tags.join(' ')} ${body}`.toLowerCase()
      if (s && !hay.includes(s)) continue
      const i = s ? body.toLowerCase().indexOf(s) : -1
      out.push({
        key: n.id,
        kind: 'note',
        title: n.title || 'Ohne Titel',
        snippet: i >= 0 ? '…' + body.slice(Math.max(0, i - 40), i + 80) + '…' : body.slice(0, 100),
        go: () => setView({ kind: 'note', id: n.id }),
      })
    }
    if (s)
      for (const f of FORMELN)
        if (`${f.title} ${f.desc}`.toLowerCase().includes(s))
          out.push({ key: f.id, kind: 'formel', title: f.title, snippet: `Formelsammlung · ${f.jahrgang}. Jahrgang`, go: () => setView({ kind: 'formeln' }) })
    return out.slice(0, 40)
  }, [q, notes, setView])

  useEffect(() => {
    setSel(0)
  }, [q])
  useEffect(() => {
    listRef.current?.children[sel]?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const choose = (i: number) => {
    results[i]?.go()
    onClose()
  }

  return (
    <Modal title="Suchen" onClose={onClose} wide>
      <input
        className="search-input big"
        autoFocus
        placeholder="Notizen, Konten, Formeln …"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setSel(Math.min(sel + 1, results.length - 1)))
          if (e.key === 'ArrowUp') (e.preventDefault(), setSel(Math.max(sel - 1, 0)))
          if (e.key === 'Enter') choose(sel)
        }}
      />
      <ul className="results" ref={listRef} role="listbox">
        {results.map((r, i) => (
          <li key={r.key} role="option" aria-selected={i === sel}>
            <button className={i === sel ? 'sel' : ''} onMouseEnter={() => setSel(i)} onClick={() => choose(i)}>
              <Icon name={r.kind === 'note' ? 'notes' : 'book'} />
              <span>
                <strong>{r.title}</strong>
                <small>{r.snippet}</small>
              </span>
            </button>
          </li>
        ))}
        {!results.length && <li className="empty small">Nichts gefunden.</li>}
      </ul>
    </Modal>
  )
}

export function CloudDialog({ onClose }: { onClose: () => void }) {
  const cloud = useCloud()
  const [mode, setMode] = useState<'login' | 'signup' | 'reset' | 'newpw'>(cloud.recovery ? 'newpw' : 'login')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true)
    setMsg(null)
    try {
      const text = await fn()
      if (text) setMsg({ ok: true, text })
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      setMsg({ ok: false, text: translate(m) })
    } finally {
      setBusy(false)
    }
  }

  const importFile = async (f: File) => {
    try {
      importBackup(JSON.parse(await f.text()))
      setMsg({ ok: true, text: 'Sicherung importiert.' })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Import fehlgeschlagen' })
    }
  }

  const backup = (
    <div className="backup-row">
      <button className="btn" onClick={downloadBackup}>
        <Icon name="download" /> Backup herunterladen
      </button>
      <button className="btn" onClick={() => fileRef.current?.click()}>
        <Icon name="upload" /> Backup importieren
      </button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
    </div>
  )

  if (!cloudAvailable)
    return (
      <Modal title="Deine Daten" onClose={onClose}>
        <p className="muted">Deine Notizen sind in diesem Browser gespeichert. Sichere sie regelmäßig als Datei.</p>
        {backup}
        {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</p>}
      </Modal>
    )

  if (cloud.session && mode !== 'newpw')
    return (
      <Modal title="Dein Heft in der Cloud" onClose={onClose}>
        <div className="acc-card">
          <Icon name="cloud" size={22} />
          <div>
            <strong>{cloud.session.user.email}</strong>
            <small>
              {cloud.syncing
                ? 'Synchronisiert gerade …'
                : cloud.lastSync
                  ? `Zuletzt synchronisiert ${new Date(cloud.lastSync).toLocaleString('de-AT')}`
                  : 'Noch nicht synchronisiert'}
            </small>
          </div>
        </div>
        {cloud.error && <p className="msg err">Sync-Fehler: {cloud.error}</p>}
        <p className="muted">Änderungen werden automatisch hochgeladen. Auf jedem Gerät, auf dem du angemeldet bist, siehst du dieselben Notizen.</p>
        <div className="backup-row">
          <button className="btn" disabled={cloud.syncing} onClick={() => void sync()}>
            <Icon name="restore" /> Jetzt synchronisieren
          </button>
          <button className="btn" onClick={() => void signOut()}>
            <Icon name="logout" /> Abmelden
          </button>
        </div>
        <hr />
        {backup}
        {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</p>}
      </Modal>
    )

  return (
    <Modal title="Dein Heft in der Cloud" onClose={onClose}>
      <div className="acc-card">
        <Icon name="cloud" size={22} />
        <div>
          <strong>U+Controll-Konto</strong>
          <small>Deine Notizen auf jedem Gerät.</small>
        </div>
      </div>
      <p className="muted">
        Mit einem Konto speichert U+Controll dein Heft zusätzlich in der Cloud. Nur du hast Zugriff darauf.
      </p>
      <form
        className="auth-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (mode === 'login') void run(async () => (await signIn(email, pw), onClose()))
          if (mode === 'signup')
            void run(async () => {
              const r = await signUp(email, pw)
              return r.needsConfirmation ? 'Fast geschafft! Bestätige deine E-Mail-Adresse über den Link, den wir dir geschickt haben.' : 'Konto erstellt.'
            })
          if (mode === 'reset') void run(async () => (await resetPassword(email), 'Wir haben dir einen Link zum Zurücksetzen geschickt.'))
          if (mode === 'newpw')
            void run(async () => {
              await updatePassword(pw)
              setMode('login')
              return 'Neues Passwort gespeichert.'
            })
        }}
      >
        {mode !== 'newpw' && (
          <label>
            E-Mail-Adresse
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        {mode !== 'reset' && (
          <label>
            {mode === 'newpw' ? 'Neues Passwort' : 'Passwort'}
            <input
              type="password"
              required
              minLength={8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
          </label>
        )}
        <div className="auth-links">
          {mode === 'login' && (
            <>
              <button type="button" className="link" onClick={() => setMode('reset')}>
                Passwort vergessen?
              </button>
              <span>
                Noch kein Konto?{' '}
                <button type="button" className="link" onClick={() => setMode('signup')}>
                  Konto erstellen
                </button>
              </span>
            </>
          )}
          {(mode === 'signup' || mode === 'reset') && (
            <button type="button" className="link" onClick={() => setMode('login')}>
              Zurück zur Anmeldung
            </button>
          )}
        </div>
        <div className="info-box">
          <Icon name="device" />
          <span>Bis du dich anmeldest, sind deine Notizen nur auf diesem Gerät gespeichert. Mit einem Backup kannst du sie auch ohne Konto mitnehmen.</span>
        </div>
        {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</p>}
        <div className="modal-foot">
          <button type="button" className="link" onClick={downloadBackup}>
            Backup herunterladen
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? '…' : { login: 'Anmelden', signup: 'Konto erstellen', reset: 'Link senden', newpw: 'Passwort speichern' }[mode]}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function translate(m: string) {
  if (/invalid login/i.test(m)) return 'E-Mail oder Passwort stimmt nicht.'
  if (/email not confirmed/i.test(m)) return 'Bitte bestätige zuerst deine E-Mail-Adresse.'
  if (/already registered/i.test(m)) return 'Für diese E-Mail gibt es schon ein Konto.'
  if (/password should be/i.test(m)) return 'Das Passwort ist zu kurz oder zu einfach.'
  if (/rate limit/i.test(m)) return 'Zu viele Versuche. Bitte warte kurz.'
  return m
}
