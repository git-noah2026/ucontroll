# U+Controll

Mitschriften für **Unternehmensrechnung und Controlling** an der HAK – ein Notizheft im Browser, das Buchhaltung versteht.

## Funktionen

- **Notizen in Ordnern** (1.–5. Jahrgang vorbereitet), Favoriten, Schlagwörter, Papierkorb, Suche mit `Strg+K`
- **Editor mit UC-Bausteinen**
  - **Buchungssatz** in Links-Rechts-Ansicht (Soll | Haben, mit Summen) oder als „Soll an Haben“, Kontovorschläge aus dem Kontenrahmen, Soll-Haben-Prüfung und „+ Steuer“ (ergänzt VSt/USt und passt das Gegenkonto an)
  - **Rechenblatt** – Tabellenkalkulation mit Excel-Formeln in deutscher Schreibweise (`=SUMME(B2:B5)`, `=WENN(B4>6;0,5;1)`, `$B$2`, SVERWEIS, RUNDEN, NBW/RMZ …), Formelleiste, Zellbezüge per Klick, Strg+D, Kopieren/Einfügen mit Excel, Zahlenformate, Eingabefelder, Summen- und Ergebnislinien
  - **29 Rechenblatt-Vorlagen**: Abschreibungsplan (linear/degressiv, Halbjahresregel), Gehaltsabrechnung mit Tarifstufen, Sonderzahlung, UVA, E/A-Rechnung, Handels-, Differenz-, Zuschlags- und Äquivalenzziffernkalkulation, BAB, DB-Rechnung, Zusatzauftrag, Forderungs-, Fremdwährungs- und Vorratsbewertung, Rechnungsabgrenzung, Gewinnverteilung, Mehr-Weniger-Rechnung, Kennzahlen/URG, Plankosten, Finanzplan …
  - **Kästen**: Merke, Definition, Beispiel, Achtung, Aufgabe, Lösung (aufklappbar) und Textfeld – jeweils mit eigener Überschrift
  - **T-Konto** mit automatischer Summe und Saldo
  - **Formel** (LaTeX, gerendert mit KaTeX)
  - **Break-even-Diagramm** mit Kosten-/Erlösgerade, Gewinn- und Verlustzone
- **Formelsammlung** mit Kennzahlen aus allen Jahrgängen – ein Klick fügt sie in die offene Notiz ein
- **Lehrplan & Vorlagen**: 49 Themen nach Semestern gemäß Lehrplan der HAK, Pflichtgegenstand Unternehmensrechnung (BGBl. Nr. 895/1994 idF BGBl. II Nr. 250/2021, Anlage A1) – jede Vorlage mit Buchungssätzen, Rechenblättern, Kästen, Aufgaben und Lösungen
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
