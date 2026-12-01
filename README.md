# U+Controll

Mitschriften für **Unternehmensrechnung und Controlling** an der HAK – ein Notizheft im Browser, das Buchhaltung versteht.

## Funktionen

- **Notizen in Ordnern** (1.–5. Jahrgang vorbereitet), Favoriten, Schlagwörter, Papierkorb, Suche mit `Strg+K`
- **Editor mit UC-Bausteinen**
  - **Buchungssatz** mit Kontovorschlägen aus dem Einheitskontenrahmen und Soll-Haben-Prüfung
  - **T-Konto** mit automatischer Summe und Saldo
  - **Formel** (LaTeX, gerendert mit KaTeX)
  - **Tabelle** für Kalkulationsschema, BAB, Lohnabrechnung
  - **Break-even-Diagramm** mit Kosten-/Erlösgerade, Gewinn- und Verlustzone
  - **Merke-Box**
- **Formelsammlung** mit Kennzahlen aus allen Jahrgängen – ein Klick fügt sie in die offene Notiz ein
- **Lehrplan & Vorlagen**: Themen pro Jahrgang, die eine Notiz mit Gliederung anlegen
- **Lokal zuerst**: alles wird sofort im Browser gespeichert; mit Konto zusätzlich über **Supabase** zwischen Geräten synchronisiert
- Backup als JSON herunterladen und importieren, helles und dunkles Design, Druck/PDF

## Entwicklung

```bash
npm install
cp .env.example .env.local   # Supabase-URL und Publishable Key eintragen
npm run dev
```

Ohne `.env.local` läuft die App rein lokal (ohne Cloud-Konto).

## Supabase

Das Schema liegt in [`supabase/migrations`](supabase/migrations). Es legt die Tabellen `folders` und `notes` an, jeweils mit `user_id` und Row Level Security, sodass jede:r nur die eigenen Daten sieht. Synchronisiert wird nach dem Prinzip „neuere Version gewinnt“; der Sync-Cursor ist ein Server-Zeitstempel (`server_updated_at`).

## Deployment

```bash
npm run deploy
```

baut die Seite mit den Werten aus `.env.local` und veröffentlicht `dist/` auf dem Branch `gh-pages` (GitHub Pages).

## Inhalte

- Kontenplan: österreichischer Einheitskontenrahmen (aus dem Projekt `kontenplan`)
- Lehrplanthemen orientieren sich am HAK-Lehrplan; schulautonome Schwerpunkte können abweichen.
