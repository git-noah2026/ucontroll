import type { JSONContent } from '@tiptap/react'
import { buildSheet, preset } from './sheets'

/* ---------------- Bausteine für Vorlagen ---------------- */

const text = (t: string): JSONContent => ({ type: 'text', text: t })
export const h2 = (t: string): JSONContent => ({ type: 'heading', attrs: { level: 2 }, content: [text(t)] })
export const h3 = (t: string): JSONContent => ({ type: 'heading', attrs: { level: 3 }, content: [text(t)] })
export const p = (t = ''): JSONContent => (t ? { type: 'paragraph', content: [text(t)] } : { type: 'paragraph' })
export const ul = (...items: string[]): JSONContent => ({
  type: 'bulletList',
  content: items.map((i) => ({ type: 'listItem', content: [p(i)] })),
})
export const ol = (...items: string[]): JSONContent => ({
  type: 'orderedList',
  content: items.map((i) => ({ type: 'listItem', content: [p(i)] })),
})
export const formel = (latex: string): JSONContent => ({ type: 'mathBlock', attrs: { latex } })

type KastenArt = 'merke' | 'definition' | 'beispiel' | 'achtung' | 'aufgabe' | 'loesung' | 'textfeld'
/** Kasten mit Text (Strings werden Absätze) oder beliebigen Blöcken. */
export const kasten = (art: KastenArt, inhalt: string | (string | JSONContent)[], titel = ''): JSONContent => ({
  type: 'merke',
  attrs: { art, titel },
  content: (Array.isArray(inhalt) ? inhalt : [inhalt]).map((x) => (typeof x === 'string' ? p(x) : x)),
})
export const merke = (t: string, titel = '') => kasten('merke', t, titel)
export const definition = (titel: string, t: string) => kasten('definition', t, titel)
export const achtung = (t: string, titel = '') => kasten('achtung', t, titel)
export const aufgabe = (t: string | (string | JSONContent)[], titel = '') => kasten('aufgabe', t, titel)
export const loesung = (inhalt: string | (string | JSONContent)[]) => kasten('loesung', inhalt)
export const textfeld = (titel: string) => kasten('textfeld', [''], titel)

export const tkonto = (name: string, soll: [string, number][], haben: [string, number][]): JSONContent => ({
  type: 'tKonto',
  attrs: {
    name,
    soll: soll.map(([t, betrag]) => ({ text: t, betrag })),
    haben: haben.map(([t, betrag]) => ({ text: t, betrag })),
  },
})
/** Buchungssatz in Links-Rechts-Ansicht. */
export const buchung = (lines: ['S' | 'H', string, number][], text = '', nr = ''): JSONContent => ({
  type: 'buchungssatz',
  attrs: { lines: lines.map(([seite, konto, betrag]) => ({ seite, konto, betrag })), text, nr, ansicht: 'lr' },
})
export const breakeven = (fixkosten: number, preis: number, kv: number): JSONContent => ({
  type: 'breakEven',
  attrs: { fixkosten, preis, kv },
})
export const blatt = (id: string): JSONContent => ({ type: 'sheet', attrs: preset(id) })
export const blattAus = (...args: Parameters<typeof buildSheet>): JSONContent => ({ type: 'sheet', attrs: buildSheet(...args) })

/** Einfache Tabelle: erste Zeile = Kopfzeile. */
export const tabelle = (rows: string[][]): JSONContent => ({
  type: 'table',
  content: rows.map((row, i) => ({
    type: 'tableRow',
    content: row.map((c) => ({ type: i === 0 ? 'tableHeader' : 'tableCell', content: [p(c)] })),
  })),
})
export const schema = (rows: [string, string][]) => tabelle([['Position', 'Betrag / Satz'], ...rows])

/* ---------------- Lehrplan ---------------- */

export interface Thema {
  id: string
  title: string
  /** Semester laut Lehrplan (1–10) */
  sem: number
  body: () => JSONContent[]
}

export interface Jahrgang {
  nr: 1 | 2 | 3 | 4 | 5
  themen: Thema[]
}

const VSt = '2500 Vorsteuer (VSt)'
const USt = '3500 Umsatzsteuer (USt)'
const LV = '3300 Lieferverbindlichkeiten'
const LF = '2000 Lieferforderungen'
const BANK = '2800 Bank'

export const LEHRPLAN: Jahrgang[] = [
  /* ======================= I. JAHRGANG ======================= */
  {
    nr: 1,
    themen: [
      {
        id: 'rechnen',
        sem: 1,
        title: 'Wirtschaftliches Rechnen',
        body: () => [
          h2('Schlussrechnung und Kettensatz'),
          p('Direkt proportional: doppelte Menge → doppelter Preis. Indirekt proportional: doppelte Arbeiter:innen → halbe Zeit.'),
          aufgabe('8 kg kosten 36 €. Wie viel kosten 13 kg?'),
          loesung(['1 kg = 36 / 8 = 4,50 €', '13 kg = 13 · 4,50 = 58,50 €']),
          h2('Prozentrechnung'),
          formel('W = G \\cdot \\frac{p}{100}'),
          merke('Vom Hundert: Grundwert = 100 %. Im Hundert (z. B. Brutto → Netto): Grundwert ist der verminderte bzw. vermehrte Wert – durch (1 + p/100) dividieren.'),
          h2('Zinsenrechnung von Hundert'),
          formel('Z = \\frac{K \\cdot p \\cdot t}{100 \\cdot 360}'),
          h2('Währungsumrechnung'),
          p('Mengennotierung: Fremdwährung je 1 EUR. EUR → Fremdwährung: multiplizieren, Fremdwährung → EUR: dividieren.'),
          h2('Rechenblatt'),
          blatt('rechnen'),
        ],
      },
      {
        id: 'grundlagen',
        sem: 1,
        title: 'Grundlagen des Rechnungswesens',
        body: () => [
          h2('Gliederung und Aufgaben'),
          ul('Finanzbuchhaltung (Dokumentation, Erfolgsermittlung)', 'Kosten- und Leistungsrechnung (Kalkulation, Steuerung)', 'Statistik und Vergleichsrechnung', 'Planungsrechnung'),
          h2('Buchführungssysteme'),
          tabelle([
            ['System', 'Wer?', 'Ergebnis'],
            ['Einnahmen-Ausgaben-Rechnung', 'kleine Unternehmen, Freiberufler:innen', 'Gewinn = Einnahmen − Ausgaben'],
            ['Doppelte Buchführung', 'rechnungslegungspflichtige Unternehmen', 'Bilanz und GuV'],
          ]),
          h2('Rechtliche Grundlagen'),
          definition('Rechnungslegungspflicht (§ 189 UGB)', 'Unternehmer:innen sind rechnungslegungspflichtig, wenn die Umsatzerlöse in zwei aufeinanderfolgenden Jahren 700.000 € oder in einem Jahr 1 Mio. € übersteigen. Kapitalgesellschaften sind es immer.'),
          h2('Buchführungs- und Aufzeichnungsvorschriften'),
          ul('Belegprinzip: keine Buchung ohne Beleg', 'vollständig, richtig, zeitgerecht und geordnet', 'Aufbewahrungspflicht: 7 Jahre (BAO)'),
          achtung('Werden Vorschriften verletzt, kann das Finanzamt die Besteuerungsgrundlagen schätzen.'),
        ],
      },
      {
        id: 'ust',
        sem: 1,
        title: 'Umsatzsteuer und Belegwesen',
        body: () => [
          h2('Funktionsweise der Umsatzsteuer'),
          p('Unternehmen verrechnen Umsatzsteuer an ihre Kund:innen und ziehen die bezahlte Vorsteuer ab. Die Differenz ist die Zahllast.'),
          formel('\\text{Zahllast} = \\text{USt} - \\text{VSt}'),
          tabelle([
            ['Steuersatz', 'Beispiele'],
            ['20 %', 'Normalsteuersatz'],
            ['10 %', 'Lebensmittel, Bücher, Personenbeförderung, Miete für Wohnzwecke'],
            ['13 %', 'z. B. Kunst, lebende Tiere, Pflanzen, Beherbergung'],
          ]),
          h2('Rechnungsmerkmale (§ 11 UStG)'),
          ul(
            'Name und Anschrift von Lieferant:in und Empfänger:in',
            'Menge und handelsübliche Bezeichnung',
            'Tag bzw. Zeitraum der Lieferung',
            'Entgelt, Steuersatz und Steuerbetrag',
            'Ausstellungsdatum und fortlaufende Rechnungsnummer',
            'UID-Nummer der Lieferant:in',
          ),
          merke('Kleinbetragsrechnungen (bis 400 € brutto) brauchen nur vereinfachte Angaben – der Bruttobetrag und der Steuersatz genügen.'),
          h2('Umsatzsteuervoranmeldung'),
          blatt('uva'),
          textfeld('Eigene Notizen zum Belegkreislauf'),
        ],
      },
      {
        id: 'ea',
        sem: 1,
        title: 'Einnahmen-Ausgaben-Rechnung',
        body: () => [
          h2('Grundsätze'),
          definition('Zufluss-Abfluss-Prinzip', 'Einnahmen und Ausgaben werden in dem Jahr erfasst, in dem sie bezahlt werden. Ausnahme: Anlagegüter werden über die Nutzungsdauer abgeschrieben.'),
          h2('Vorgeschriebene Aufzeichnungen'),
          ul('Einnahmen-Ausgaben-Aufzeichnung mit Belegnummer', 'Anlagenverzeichnis', 'Wareneingangsbuch (bei Handelsbetrieben)', 'Aufzeichnungen für die Umsatzsteuer'),
          h2('Erfolgsermittlung'),
          blatt('ea'),
          h2('Abschreibung in der E/A-Rechnung'),
          p('Anlagegüter mit Anschaffungskosten über der GWG-Grenze werden linear über die Nutzungsdauer abgeschrieben.'),
          blatt('afa'),
          h2('Einkommensteuererklärung'),
          p('Beilage E1a für betriebliche Einkünfte; der Gewinn fließt in die Einkommensteuererklärung E1.'),
        ],
      },
      {
        id: 'afa',
        sem: 1,
        title: 'Abschreibung (AfA) und Anlagenverzeichnis',
        body: () => [
          h2('Begriff'),
          definition('Absetzung für Abnutzung (AfA)', 'Verteilung der Anschaffungskosten eines abnutzbaren Anlageguts auf seine betriebsgewöhnliche Nutzungsdauer.'),
          h2('Anschaffungskosten'),
          formel('\\text{AK} = \\text{Kaufpreis} - \\text{Preisnachlässe} + \\text{Anschaffungsnebenkosten}'),
          h2('Lineare AfA und Halbjahresregel'),
          formel('\\text{AfA} = \\frac{\\text{AK}}{\\text{ND}}'),
          merke('Wird das Anlagegut im 2. Halbjahr in Betrieb genommen, gibt es im ersten Jahr nur die halbe Jahres-AfA. Das gilt auch beim Ausscheiden im 1. Halbjahr.'),
          h2('Degressive AfA'),
          p('Ein fester Prozentsatz (höchstens 30 %) vom jeweiligen Buchwert. Ein Wechsel zur linearen AfA ist erlaubt – der Abschreibungsplan unten wechselt automatisch, wenn die lineare Rest-AfA höher ist.'),
          h2('Abschreibungsplan'),
          p('Ändere die gelben Eingabefelder – alle Werte rechnen sich neu. Methode „linear“ oder „degressiv“ eintragen.'),
          blatt('afa'),
          h2('Geringwertige Wirtschaftsgüter'),
          p('Anlagegüter bis 1.000 € (netto, bei Vorsteuerabzug) dürfen im Jahr der Anschaffung voll abgeschrieben werden.'),
          h2('Buchungen'),
          buchung([['S', '0640 LKW', 48000], ['S', VSt, 9600], ['H', LV, 57600]], 'Kauf LKW auf Ziel', '1'),
          buchung([['S', '7010 Abschreibungen von Sachanlagen (Absetzung für Abnutzung, AfA)', 3000], ['H', '0640 LKW', 3000]], 'AfA 1. Jahr (Halbjahres-AfA), direkte Abschreibung', '2'),
          buchung([['S', '0670 Geringwertige Betriebs- und Geschäftsausstattung', 800], ['S', VSt, 160], ['H', BANK, 960]], 'Kauf GWG', '3'),
          buchung([['S', '7060 Abschreibungen geringwertiger Wirtschaftsgüter', 800], ['H', '0670 Geringwertige Betriebs- und Geschäftsausstattung', 800]], 'Sofortabschreibung GWG', '4'),
          h2('Anlagenverzeichnis'),
          tabelle([
            ['Anlagegut', 'Anschaffung', 'AK', 'ND', 'AfA', 'Buchwert'],
            ['', '', '', '', '', ''],
          ]),
        ],
      },
      {
        id: 'doppik',
        sem: 2,
        title: 'Systematik der doppelten Buchführung',
        body: () => [
          h2('Bilanz'),
          formel('\\text{Aktiva (Vermögen)} = \\text{Passiva (Kapital)}'),
          h2('Bestandskonten'),
          merke('Aktivkonten: Anfangsbestand und Zugänge im Soll, Abgänge im Haben. Passivkonten genau umgekehrt.'),
          tkonto('2800 Bank', [['AB', 5000], ['Kundenzahlung', 1200]], [['Lieferantenzahlung', 800]]),
          h2('Erfolgskonten'),
          p('Aufwände (Klassen 5–8) werden im Soll gebucht, Erträge (Klasse 4, 8) im Haben. Sie werden über das GuV-Konto abgeschlossen.'),
          h2('Kontenrahmen (ÖPWZ) und Kontenplan'),
          tabelle([
            ['Klasse', 'Inhalt'],
            ['0', 'Anlagevermögen'],
            ['1', 'Vorräte'],
            ['2', 'Sonstiges Umlaufvermögen, Rechnungsabgrenzungen'],
            ['3', 'Rückstellungen, Verbindlichkeiten'],
            ['4', 'Betriebliche Erträge'],
            ['5', 'Material- und Wareneinsatz'],
            ['6', 'Personalaufwand'],
            ['7', 'Abschreibungen und sonstige betriebliche Aufwendungen'],
            ['8', 'Finanzerträge und -aufwendungen, Steuern vom Einkommen'],
            ['9', 'Eigenkapital, Abschlusskonten'],
          ]),
          h2('Der Buchungssatz'),
          p('Soll an Haben: Zuerst das Konto im Soll, dann das Konto im Haben. Die Summen beider Seiten sind immer gleich.'),
          buchung([['S', BANK, 1200], ['H', LF, 1200]], 'Kunde überweist offene Rechnung'),
        ],
      },
      {
        id: 'einkauf-verkauf',
        sem: 2,
        title: 'Einkauf, Verkauf und Rechnungsausgleich',
        body: () => [
          h2('Wareneinkauf auf Ziel'),
          buchung([['S', '5000 Handelswareneinsatz 20%', 1000], ['S', VSt, 200], ['H', LV, 1200]], 'ER 1: Wareneinkauf', 'ER 1'),
          h2('Warenverkauf auf Ziel'),
          buchung([['S', LF, 2400], ['H', '4000 Handelswarenerlöse 20%', 2000], ['H', USt, 400]], 'AR 1: Warenverkauf', 'AR 1'),
          h2('Rücksendungen'),
          p('Rücksendungen werden als Umkehrung der ursprünglichen Buchung erfasst – die Steuer wird mitkorrigiert.'),
          buchung([['S', LV, 120], ['H', '5000 Handelswareneinsatz 20%', 100], ['H', VSt, 20]], 'Rücksendung an Lieferanten'),
          h2('Rechnungsausgleich'),
          buchung([['S', LV, 1080], ['H', BANK, 1080]], 'Banküberweisung an Lieferanten'),
          buchung([['S', '2700 Kassa', 2400], ['H', LF, 2400]], 'Kunde zahlt bar'),
          aufgabe('Verkauf von Waren um 3.500 € netto auf Ziel, 20 % USt. Bilde den Buchungssatz.'),
          loesung([buchung([['S', LF, 4200], ['H', '4000 Handelswarenerlöse 20%', 3500], ['H', USt, 700]])]),
        ],
      },
      {
        id: 'fallstudie-1',
        sem: 2,
        title: 'Fallstudie: Belegsammlung I. Jahrgang',
        body: () => [
          h2('Ausgangssituation'),
          textfeld('Unternehmen, Branche, Zeitraum'),
          h2('Belege'),
          aufgabe('Beleg 1:'),
          aufgabe('Beleg 2:'),
          h2('Lösungen'),
          loesung(['']),
          h2('Auswertung'),
          blatt('uva'),
        ],
      },
    ],
  },

  /* ======================= II. JAHRGANG ======================= */
  {
    nr: 2,
    themen: [
      {
        id: 'anlagenkauf',
        sem: 3,
        title: 'Kauf von Anlagegütern und GWG',
        body: () => [
          h2('Anschaffungskosten aktivieren'),
          p('Anschaffungsnebenkosten (Transport, Montage, Gebühren) werden mit dem Anlagegut aktiviert.'),
          buchung([['S', '0400 Maschinen', 25000], ['S', VSt, 5000], ['H', LV, 30000]], 'Kauf einer Maschine'),
          buchung([['S', '0400 Maschinen', 800], ['S', VSt, 160], ['H', BANK, 960]], 'Montagekosten (Anschaffungsnebenkosten)'),
          h2('Geringwertige Wirtschaftsgüter'),
          merke('Bis 1.000 € netto: Wahlrecht zur Sofortabschreibung im Anschaffungsjahr.'),
          h2('Abschreibungsplan'),
          blatt('afa'),
        ],
      },
      {
        id: 'nebenkosten-nachlaesse',
        sem: 3,
        title: 'Bezugs- und Versandkosten, Preisnachlässe',
        body: () => [
          h2('Bezugskosten'),
          p('Bezugskosten beim Wareneinkauf erhöhen den Einstandspreis.'),
          buchung([['S', '5000 Handelswareneinsatz 20%', 60], ['S', VSt, 12], ['H', BANK, 72]], 'Frachtkosten beim Einkauf'),
          h2('Versandkosten'),
          buchung([['S', '7300 Ausgangsfrachten 20% (Transportfrachten durch Dritte)', 45], ['S', VSt, 9], ['H', '2700 Kassa', 54]], 'Paketzustellung an Kunden'),
          h2('Preisnachlässe'),
          definition('Rabatt', 'Sofortiger Preisnachlass auf der Rechnung – wird nicht gebucht, nur der verminderte Betrag.'),
          definition('Skonto', 'Preisnachlass für Zahlung innerhalb der Skontofrist. Er vermindert nachträglich Aufwand bzw. Erlös – die Steuer wird anteilig korrigiert.'),
          buchung([['S', LV, 1200], ['H', BANK, 1176], ['H', '5000 Handelswareneinsatz 20%', 20], ['H', VSt, 4]], 'Zahlung an Lieferanten mit 2 % Skonto'),
        ],
      },
      {
        id: 'mahnung',
        sem: 3,
        title: 'Rechnungsausgleich mit Skonto, Mahnspesen und Verzugszinsen',
        body: () => [
          h2('Kunde zahlt mit Skonto'),
          buchung([['S', BANK, 2352], ['S', '4000 Handelswarenerlöse 20%', 40], ['S', USt, 8], ['H', LF, 2400]], 'Kunde zahlt abzüglich 2 % Skonto'),
          h2('Mahnspesen und Verzugszinsen'),
          buchung([['S', LF, 25], ['H', '4890 Mahnspesenvergütungen', 25]], 'Mahnspesen an Kunden verrechnet'),
          buchung([['S', LF, 48], ['H', '8055 Verzugszinsenerträge', 48]], 'Verzugszinsen an Kunden verrechnet'),
          buchung([['S', '8320 Verzugszinsenaufwand', 30], ['S', '8321 Mahnspesenaufwand', 15], ['H', LV, 45]], 'Lieferant verrechnet Verzugszinsen und Mahnspesen'),
          merke('Mahnspesen und Verzugszinsen sind nicht umsatzsteuerbar – keine USt bzw. VSt.'),
        ],
      },
      {
        id: 'kfz-steuern',
        sem: 3,
        title: 'Kfz-Betriebskosten, Steuern und Umlagen',
        body: () => [
          h2('Pkw und Kombis'),
          achtung('Für Pkw und Kombis gibt es grundsätzlich keinen Vorsteuerabzug (Ausnahmen: Fiskal-Lkw, E-Autos bis zu bestimmten Grenzen). Die Vorsteuer wird Teil des Aufwands.'),
          buchung([['S', '7320 PKW & Kombis Betriebsaufwand', 96], ['H', '2700 Kassa', 96]], 'Tankrechnung Pkw (brutto, kein Vorsteuerabzug)'),
          h2('Lkw'),
          buchung([['S', '7330 LKW Betriebsaufwand', 150], ['S', VSt, 30], ['H', BANK, 180]], 'Tankrechnung Lkw'),
          h2('Privatanteil'),
          blatt('kfz'),
          h2('Steuern und Umlagen'),
          tabelle([
            ['Abgabe', 'Konto'],
            ['Grundsteuer', '7100 Grundsteuer'],
            ['Kammerumlage', '7780 Kammerumlage'],
            ['Gebühren', '7180 Gebühren'],
            ['Kfz-Steuer Lkw', '7332 Kraftfahrzeugssteuer LKW'],
          ]),
        ],
      },
      {
        id: 'saldenbilanz',
        sem: 3,
        title: 'Summen- und Saldenbilanz, Bilanz und GuV',
        body: () => [
          h2('Summen- und Saldenbilanz'),
          p('Kontrolliert, ob alle Buchungen im Soll und Haben gleich hoch erfasst wurden.'),
          blatt('saldenbilanz'),
          h2('Vom Saldo zum Abschluss'),
          ol('Bestandskonten → Schlussbilanzkonto', 'Erfolgskonten → GuV-Konto', 'Saldo GuV (Gewinn/Verlust) → Eigenkapital'),
          h2('Bilanz'),
          textfeld('Aktiva'),
          textfeld('Passiva'),
          h2('Gewinn- und Verlustrechnung'),
          textfeld('Erträge und Aufwendungen'),
        ],
      },
      {
        id: 'sonstige-gf',
        sem: 3,
        title: 'Anzahlungen, Emballagen und Leasing',
        body: () => [
          h2('Geleistete Anzahlungen'),
          buchung([['S', '1800 Geleistete Anzahlungen auf Vorräte 20%', 2000], ['S', VSt, 400], ['H', BANK, 2400]], 'Anzahlung an Lieferanten'),
          h2('Erhaltene Anzahlungen'),
          buchung([['S', BANK, 3600], ['H', '3200 Erhaltene Anzahlungen 20%', 3000], ['H', USt, 600]], 'Anzahlung von Kunden'),
          merke('Die Umsatzsteuer entsteht bei Anzahlungen bereits mit der Vereinnahmung (Mindest-Istbesteuerung).'),
          h2('Emballagen'),
          p('Leihverpackungen, die zurückgegeben werden können – sie werden gesondert verrechnet und bei Rückgabe gutgeschrieben.'),
          h2('Leasing'),
          definition('Operating-Leasing', 'Das Leasinggut bleibt bei der Leasinggeberin; die Raten sind Aufwand (7440 Leasingaufwand).'),
          buchung([['S', '7460 Leasingaufwand LKW', 900], ['S', VSt, 180], ['H', BANK, 1080]], 'Leasingrate Lkw'),
        ],
      },
      {
        id: 'wertpapiere',
        sem: 3,
        title: 'Aktien und Anleihen',
        body: () => [
          h2('Bankabrechnung'),
          blatt('wertpapiere'),
          h2('Buchungen'),
          buchung([['S', '2620 Aktien des Umlaufvermögens', 4276.25], ['H', BANK, 4276.25]], 'Kauf von Aktien lt. Abrechnung'),
          buchung([['S', '2650 Festverzinsliche Wertpapiere des Umlaufvermögens', 9875], ['S', '8053 Endbesteuerte Zinserträge für Wertpapiere des Umlaufvermögens', 98.63], ['H', BANK, 9973.63]], 'Kauf Anleihe mit Stückzinsen'),
          merke('Bezahlte Stückzinsen mindern die Zinserträge; Dividenden und Zinsen sind mit 27,5 % KESt endbesteuert.'),
        ],
      },
      {
        id: 'ausland',
        sem: 4,
        title: 'Waren- und Zahlungsverkehr mit dem Ausland',
        body: () => [
          h2('Innergemeinschaftlicher Erwerb'),
          p('Die Erwerberin schuldet die Erwerbsteuer und kann sie gleichzeitig als Vorsteuer abziehen.'),
          buchung(
            [['S', '5000 Handelswareneinsatz 20%', 5000], ['S', '2510 Vorsteuer aus ig. Erwerben', 1000], ['H', '3360 Lieferverbindlichkeiten Währungsunion', 5000], ['H', '3510 Erwerbssteuer (USt aus ig. Erwertben)', 1000]],
            'Wareneinkauf aus Deutschland',
          ),
          h2('Innergemeinschaftliche Lieferung'),
          buchung([['S', LF, 8000], ['H', '4010 Erlöse aus ig. Lieferungen', 8000]], 'Lieferung an Unternehmen in Italien (steuerfrei)'),
          merke('Voraussetzungen für die steuerfreie ig. Lieferung: gültige UID der Empfängerin, Warenbewegung in einen anderen EU-Staat, Nachweis (z. B. CMR) und Meldung in der Zusammenfassenden Meldung.'),
          h2('Drittland: Import und Export'),
          buchung([['S', '2520 Einfuhrumsatzsteuer', 400], ['H', '3570 Verbindlichkeiten Zollamt', 400]], 'Einfuhrumsatzsteuer beim Import'),
          buchung([['S', LF, 6000], ['H', '4015 Exporterlöse', 6000]], 'Export in die Schweiz (steuerfrei)'),
          h2('Fremdwährung'),
          blatt('rechnen'),
        ],
      },
      {
        id: 'personal',
        sem: 4,
        title: 'Personalverrechnung: laufende Bezüge',
        body: () => [
          h2('Vom Brutto zum Netto'),
          p('Die gelben Felder sind Eingaben. Sätze, Höchstbeitragsgrundlage und Tarifstufen sind Beispielwerte – trage die Werte des aktuellen Jahres aus dem Unterricht ein.'),
          blatt('gehalt'),
          h2('Lohnnebenkosten der Dienstgeber:in'),
          ul('SV-Dienstgeberanteil → Österreichische Gesundheitskasse', 'Betriebliche Vorsorge (1,53 %) → ÖGK an die Vorsorgekasse', 'DB und DZ → Finanzamt', 'Kommunalsteuer (3 %) → Gemeinde'),
          h2('Buchungen'),
          buchung(
            [['S', '6200 Gehälter', 3200], ['H', '3600 Verbindlichkeite Gesundheitskasse', 578.24], ['H', '3540 Verbindlichkeite Finanzamt (Verrechnungskonto Finanzamt)', 344], ['H', '3850 Verbindlichkeiten gegen Mitarbeiter aus de rBezugsverrechnung', 2277.76]],
            'Gehaltsabrechnung',
          ),
          buchung(
            [
              ['S', '6560 Gesetzlicher Sozialaufwand Angestellte', 671.36],
              ['S', '6441 Aufwand für Betriebliche Vorsorgekassen Angestellte', 48.96],
              ['S', '6660 Dienstgeberbeitrag Angestellte', 118.4],
              ['S', '6670 Zuschlag zum DB Angestellte', 11.52],
              ['S', '6680 Kommunalssteuer Angestellte', 96],
              ['H', '3600 Verbindlichkeite Gesundheitskasse', 720.32],
              ['H', '3540 Verbindlichkeite Finanzamt (Verrechnungskonto Finanzamt)', 129.92],
              ['H', '3610 Verbindlichkeiten Gemeinde (Stadt)', 96],
            ],
            'Lohnnebenkosten der Dienstgeber:in',
          ),
          buchung([['S', '3850 Verbindlichkeiten gegen Mitarbeiter aus de rBezugsverrechnung', 2277.76], ['H', BANK, 2277.76]], 'Auszahlung'),
          merke('Abfuhr von SV, Lohnsteuer, DB, DZ und Kommunalsteuer bis zum 15. des Folgemonats.'),
        ],
      },
      {
        id: 'sonstige-bezuege',
        sem: 4,
        title: 'Sonstige Bezüge (Sonderzahlungen)',
        body: () => [
          h2('Urlaubszuschuss und Weihnachtsremuneration'),
          p('Sonderzahlungen werden begünstigt besteuert: Nach dem Freibetrag gilt bis zum Jahressechstel ein fester Steuersatz von 6 %.'),
          blatt('sonderzahlung'),
          definition('Jahressechstel', 'Ein Sechstel der im Kalenderjahr zugeflossenen laufenden Bezüge – bis zu dieser Grenze sind sonstige Bezüge begünstigt.'),
          buchung([['S', '6220 Sonderzahlungen Angestellte', 3200], ['H', '3600 Verbindlichkeite Gesundheitskasse', 546.24], ['H', '3540 Verbindlichkeite Finanzamt (Verrechnungskonto Finanzamt)', 122.03], ['H', '3850 Verbindlichkeiten gegen Mitarbeiter aus de rBezugsverrechnung', 2531.73]], 'Urlaubszuschuss (Werte aus dem Rechenblatt)'),
        ],
      },
      {
        id: 'besondere-dv',
        sem: 4,
        title: 'Lehrlinge, Geringfügige, Zulagen, Sachbezüge, Reisekosten',
        body: () => [
          h2('Lehrlinge'),
          p('Lehrlingsentschädigung laut Kollektivvertrag; begünstigte SV-Sätze.'),
          h2('Geringfügig Beschäftigte'),
          definition('Geringfügigkeitsgrenze', 'Monatliche Entgeltgrenze, bis zu der nur Unfallversicherung anfällt. Aktuellen Wert eintragen: ____ €'),
          h2('Zulagen und Zuschläge'),
          ul('Überstundenzuschläge (50 % bzw. 100 %)', 'Schmutz-, Erschwernis- und Gefahrenzulagen', 'Sonn-, Feiertags- und Nachtarbeitszuschläge'),
          h2('Sachbezüge'),
          p('Geldwerte Vorteile (z. B. Firmen-Pkw zur Privatnutzung) erhöhen die Bemessungsgrundlagen, werden aber nicht ausbezahlt.'),
          h2('Aufwandsentschädigungen (Reisekosten)'),
          tabelle([
            ['Art', 'Konto', 'Satz laut Unterricht'],
            ['Tagesgeld Inland', '7360 Tagesgelder Inland', ''],
            ['Nächtigungsgeld Inland', '7364 Nächtigungsgelder Inland', ''],
            ['Kilometergeld', '7345 Kilometergelder Inland', ''],
          ]),
          blatt('gehalt'),
        ],
      },
      {
        id: 'beendigung',
        sem: 4,
        title: 'Beendigung von Dienstverhältnissen',
        body: () => [
          h2('Beendigungsarten'),
          ul('Kündigung durch Dienstgeber:in oder Dienstnehmer:in', 'einvernehmliche Auflösung', 'Entlassung und vorzeitiger Austritt', 'Zeitablauf'),
          h2('Ansprüche'),
          definition('Urlaubsersatzleistung', 'Abgeltung des nicht verbrauchten Urlaubs bei Beendigung.'),
          definition('Abfertigung neu', 'Die Dienstgeber:in zahlt laufend 1,53 % in die Betriebliche Vorsorgekasse; die Auszahlung erfolgt durch die Kasse.'),
          definition('Kündigungsentschädigung', 'Entgelt für die Dauer der Kündigungsfrist bei unberechtigter Entlassung oder berechtigtem Austritt.'),
          h2('Endabrechnung'),
          textfeld('Berechnung'),
        ],
      },
      {
        id: 'abgaben',
        sem: 4,
        title: 'Abrechnung mit Gesundheitskasse, Finanzamt und Gemeinde',
        body: () => [
          h2('Wer bekommt was?'),
          tabelle([
            ['Empfänger:in', 'Abgaben', 'Fällig', 'Meldung'],
            ['Österreichische Gesundheitskasse', 'SV (DN + DG), BV', '15. des Folgemonats', 'mBGM'],
            ['Finanzamt', 'Lohnsteuer, DB, DZ', '15. des Folgemonats', 'Lohnzettel L16'],
            ['Gemeinde', 'Kommunalsteuer', '15. des Folgemonats', 'Jahreserklärung bis 31. März'],
          ]),
          h2('Lohnkonto'),
          p('Für jede Dienstnehmer:in ist ein Lohnkonto zu führen (Bezüge, Abzüge, Zeiträume).'),
          h2('Arbeitnehmerveranlagung mit FinanzOnline'),
          ol('Anmelden in FinanzOnline', 'Formular L1 ausfüllen (Werbungskosten, Sonderausgaben, außergewöhnliche Belastungen)', 'Absenden und Bescheid abwarten'),
          h2('Schriftverkehr'),
          textfeld('Musterschreiben an Gesundheitskasse / Finanzamt'),
        ],
      },
      {
        id: 'edv',
        sem: 4,
        title: 'Computerunterstütztes Rechnungswesen',
        body: () => [
          h2('Stammdaten'),
          ul('Firmenstammdaten', 'Kund:innen und Lieferant:innen (Personenkonten)', 'Artikel', 'Anlagen', 'Dienstnehmer:innen'),
          h2('Laufende Buchungen'),
          ul('Belege kontieren und erfassen', 'USt-Zahllast ermitteln', 'Lagerbuchhaltung und Fakturierung', 'Offene Posten verwalten', 'Anlagenverzeichnis führen'),
          h2('Auswertungen'),
          ul('Saldenliste', 'Bilanz und GuV', 'UVA', 'Offene-Posten-Liste'),
          achtung('Regelmäßige Datensicherung nicht vergessen!'),
          textfeld('Notizen zur verwendeten Software'),
        ],
      },
    ],
  },

  /* ======================= III. JAHRGANG ======================= */
  {
    nr: 3,
    themen: [
      {
        id: 'kore-grundlagen',
        sem: 5,
        title: 'Grundlagen der Kostenrechnung',
        body: () => [
          h2('Aufgaben'),
          ul('Preisbildung (Kalkulation)', 'Entscheidungsgrundlagen', 'Kontrolle der Wirtschaftlichkeit', 'Ermittlung des Betriebserfolgs'),
          h2('Grundbegriffe'),
          tabelle([
            ['Begriffspaar', 'Bedeutung'],
            ['Auszahlung / Einzahlung', 'Abfluss / Zufluss liquider Mittel'],
            ['Ausgabe / Einnahme', 'inkl. Forderungen und Verbindlichkeiten'],
            ['Aufwand / Ertrag', 'Werteverzehr / Wertzuwachs einer Periode (FIBU)'],
            ['Kosten / Leistungen', 'betrieblicher Werteverzehr für die Leistungserstellung (KLR)'],
          ]),
          definition('Neutraler Aufwand', 'betriebsfremd, periodenfremd oder außerordentlich – wird nicht zu Kosten.'),
          definition('Kalkulatorische Kosten', 'Anderskosten (anders bewertet, z. B. kalk. AfA) und Zusatzkosten (kein Aufwand, z. B. kalk. Unternehmerlohn).'),
          h2('Kostenrechnungssysteme'),
          tabelle([
            ['', 'Vollkosten', 'Teilkosten'],
            ['Istkosten', 'Istkostenrechnung', 'Direct Costing'],
            ['Plankosten', 'starre Plankostenrechnung', 'Grenzplankostenrechnung'],
          ]),
        ],
      },
      {
        id: 'bezugskalk',
        sem: 5,
        title: 'Bezugskalkulation und Einstandspreis',
        body: () => [
          h2('Vom Listenpreis zum Einstandspreis'),
          formel('\\text{EP} = \\text{LP} - \\text{Rabatt} - \\text{Skonto} + \\text{Bezugskosten}'),
          blatt('handel'),
          h2('Verbuchung'),
          buchung([['S', '5000 Handelswareneinsatz 20%', 900], ['S', VSt, 180], ['H', LV, 1080]], 'Einkauf zum Zieleinkaufspreis'),
          buchung([['S', '5000 Handelswareneinsatz 20%', 50], ['S', VSt, 10], ['H', '2700 Kassa', 60]], 'Bezugskosten'),
        ],
      },
      {
        id: 'kostenarten',
        sem: 5,
        title: 'Kostenartenrechnung',
        body: () => [
          h2('Von den Aufwendungen zu den Kosten'),
          p('Neutrale Aufwände werden ausgeschieden, kalkulatorische Kosten ergänzt.'),
          blatt('kostenarten'),
          h2('Kalkulatorische Kosten'),
          ul('kalkulatorische Abschreibung (vom Wiederbeschaffungswert)', 'kalkulatorische Zinsen (auf das betriebsnotwendige Kapital)', 'kalkulatorischer Unternehmerlohn (bei Einzelunternehmen)', 'kalkulatorische Miete (eigene Räume)', 'kalkulatorische Wagnisse'),
          h2('Einzel- und Gemeinkosten'),
          definition('Einzelkosten', 'direkt einem Kostenträger zurechenbar (Fertigungsmaterial, Fertigungslöhne).'),
          definition('Gemeinkosten', 'nur über Schlüssel bzw. Kostenstellen zurechenbar.'),
        ],
      },
      {
        id: 'bab',
        sem: 5,
        title: 'Kostenstellenrechnung (BAB)',
        body: () => [
          h2('Aufbau'),
          p('Im Betriebsabrechnungsbogen werden die Gemeinkosten auf Kostenstellen verteilt und Zuschlagssätze ermittelt.'),
          blatt('bab'),
          h2('Zuschlagssätze'),
          formel('\\text{Zuschlagssatz} = \\frac{\\text{Gemeinkosten der Kostenstelle}}{\\text{Zuschlagsbasis}} \\cdot 100'),
          merke('Basis für MGK ist das Fertigungsmaterial, für FGK die Fertigungslöhne, für VwGK und VtGK die Herstellkosten.'),
        ],
      },
      {
        id: 'kostentraeger',
        sem: 5,
        title: 'Kostenträgerstück- und Kostenträgerzeitrechnung',
        body: () => [
          h2('Zuschlagskalkulation'),
          blatt('zuschlag'),
          h2('Divisions- und Äquivalenzziffernkalkulation'),
          blatt('aequivalenz'),
          h2('Kostenträgerzeitrechnung'),
          p('Kosten und Leistungen einer Periode je Produktgruppe – Grundlage für die Kostenträgererfolgsrechnung.'),
        ],
      },
      {
        id: 'absatzkalk',
        sem: 5,
        title: 'Absatz- und Differenzkalkulation',
        body: () => [
          h2('Vorwärtskalkulation'),
          blatt('handel'),
          h2('Rückwärtskalkulation'),
          p('Vom vorgegebenen Verkaufspreis zum höchstens zahlbaren Einkaufspreis – alle Schritte umgekehrt, „im Hundert“ wird zu „vom Hundert“.'),
          h2('Differenzkalkulation'),
          blatt('differenz'),
          h2('Verbuchung des Verkaufs'),
          buchung([['S', LF, 162], ['H', '4000 Handelswarenerlöse 20%', 135], ['H', USt, 27]], 'Verkauf zum Listenverkaufspreis'),
        ],
      },
      {
        id: 'teilkosten',
        sem: 5,
        title: 'Teilkostenrechnung und Direct Costing',
        body: () => [
          h2('Fixe und variable Kosten'),
          formel('K = K_f + k_v \\cdot x'),
          h2('Deckungsbeitrag'),
          formel('db = p - k_v'),
          blatt('db'),
          h2('Break-even-Analyse'),
          formel('x_{BEP} = \\frac{K_f}{p - k_v}'),
          breakeven(12000, 50, 30),
          h2('Entscheidungen'),
          blatt('zusatz'),
          merke('Kurzfristig ist jeder Preis über den variablen Stückkosten vorteilhaft, wenn freie Kapazitäten bestehen.'),
        ],
      },
      {
        id: 'betriebserfolg',
        sem: 5,
        title: 'Betriebserfolgsermittlung',
        body: () => [
          h2('Kostenträgererfolgsrechnung'),
          blatt('betriebserfolg'),
          merke('Betriebserfolg (KLR) und Unternehmenserfolg (FIBU) unterscheiden sich um das neutrale Ergebnis und die kalkulatorischen Korrekturen.'),
        ],
      },
      {
        id: 'branchen',
        sem: 6,
        title: 'Branchenspezifische Kalkulationen',
        body: () => [
          h2('Dienstleistung: Stundensatz'),
          blattAus('Stundensatzkalkulation', [320, 140], [
            ['Personalkosten pro Jahr', ['52000', 'in,eur']],
            ['Gemeinkosten pro Jahr', ['18000', 'in,eur']],
            ['verrechenbare Stunden pro Jahr', ['1400', 'in,int']],
            [['Selbstkosten je Stunde', 'b'], ['=(B1+B2)/B3', 'b,sum,eur']],
            ['Gewinnzuschlag', ['15%', 'in,pct']],
            [['Stundensatz netto', 'b'], ['=B4*(1+B5)', 'b,total,eur']],
          ]),
          h2('Produktion'),
          blatt('zuschlag'),
          h2('Handel'),
          blatt('handel'),
        ],
      },
      {
        id: 'jab-grundlagen',
        sem: 6,
        title: 'Grundlagen der Jahresabschlussarbeiten',
        body: () => [
          h2('Reihenfolge der Abschlussarbeiten'),
          ol('Inventur', 'Abschreibungen', 'Bewertung der Vorräte', 'Bewertung der Forderungen', 'Rechnungsabgrenzungen', 'Rückstellungen', 'Umsatzsteuer-Abschluss', 'Abschluss der Konten'),
          h2('Inventur und Inventar'),
          definition('Inventur', 'Tätigkeit: körperliche bzw. buchmäßige Bestandsaufnahme zum Stichtag.'),
          definition('Inventar', 'Ergebnis: Verzeichnis aller Vermögensteile und Schulden nach Art, Menge und Wert.'),
          h2('Bewertungsgrundsätze (§ 201 UGB)'),
          ul('Vorsichtsprinzip', 'Einzelbewertung', 'Stichtagsprinzip', 'Realisationsprinzip: Gewinne erst, wenn realisiert', 'Imparitätsprinzip: Verluste schon, wenn absehbar', 'Bewertungsstetigkeit'),
          h2('Wertmaßstäbe'),
          tabelle([
            ['Vermögen / Schulden', 'Bewertung'],
            ['Anlagevermögen', 'Anschaffungs-/Herstellungskosten − AfA (gemildertes Niederstwertprinzip)'],
            ['Umlaufvermögen', 'strenges Niederstwertprinzip'],
            ['Verbindlichkeiten', 'Höchstwertprinzip (Erfüllungsbetrag)'],
          ]),
        ],
      },
      {
        id: 'anlagenbewertung',
        sem: 6,
        title: 'Anlagenbewertung: Zugänge, Instandhaltung, Ausscheiden',
        body: () => [
          h2('Instandhaltung oder Herstellungsaufwand?'),
          tabelle([
            ['Maßnahme', 'Behandlung'],
            ['Instandhaltung (laufende Erhaltung)', 'sofort Aufwand (7200 Instandhaltung durch Dritte)'],
            ['Instandsetzung (wesentliche Erhaltung)', 'Aufwand, bei Gebäuden ggf. verteilt'],
            ['Umbau und Erweiterung (Wesensänderung)', 'aktivieren und abschreiben'],
          ]),
          buchung([['S', '7200 Instandhaltung durch Dritte', 600], ['S', VSt, 120], ['H', LV, 720]], 'Reparatur einer Maschine'),
          h2('Ausscheiden von Anlagegütern'),
          blatt('abgang'),
          buchung([['S', '7010 Abschreibungen von Sachanlagen (Absetzung für Abnutzung, AfA)', 1875], ['H', '0640 LKW', 1875]], 'AfA bis zum Ausscheiden'),
          buchung([['S', '7820 Buchwert abgegangener Anlagen', 5625], ['H', '0640 LKW', 5625]], 'Ausbuchen des Restbuchwerts'),
          buchung([['S', BANK, 7200], ['H', '4600 Erlöse aus dem Abgang von Anlagen', 6000], ['H', USt, 1200]], 'Verkaufserlös'),
        ],
      },
      {
        id: 'vorraete',
        sem: 6,
        title: 'Waren-, Material- und Erzeugnisbewertung',
        body: () => [
          h2('Bewertungsverfahren'),
          ul('Einzelbewertung', 'gewogener Durchschnittspreis', 'gleitender Durchschnittspreis', 'Festwert'),
          blatt('vorrat'),
          h2('Unfertige und fertige Erzeugnisse'),
          p('Bewertung zu Herstellungskosten (Material- und Fertigungseinzel- und -gemeinkosten), höchstens zum niedrigeren Stichtagswert.'),
          buchung([['S', '1500 Fertige Erzeugnisse', 4000], ['H', '4500 Bestandsveränderungen', 4000]], 'Bestandserhöhung fertige Erzeugnisse'),
          h2('Buchungsübungen'),
          aufgabe('Bilde die Buchungssätze für die Bestandsveränderung bei einer Bestandsminderung von 2.500 €.'),
          loesung([buchung([['S', '4500 Bestandsveränderungen', 2500], ['H', '1500 Fertige Erzeugnisse', 2500]])]),
        ],
      },
    ],
  },

  /* ======================= IV. JAHRGANG ======================= */
  {
    nr: 4,
    themen: [
      {
        id: 'forderungen',
        sem: 7,
        title: 'Bewertung von Forderungen und Verbindlichkeiten',
        body: () => [
          h2('Einteilung der Forderungen'),
          ul('einbringlich: Nennwert', 'zweifelhaft: Einzelwertberichtigung auf den wahrscheinlichen Wert', 'uneinbringlich: abschreiben, USt korrigieren'),
          blatt('forderungen'),
          h2('Buchungen'),
          buchung([['S', '7806 Zuweisungen an WB zu Forderungen', 3000], ['H', '2080 Einzelwertberichtigungen zu Lieferforderungen Inland', 3000]], 'Bildung der EWB'),
          buchung([['S', '7802 Abschreibung von Forderungen 20%', 1000], ['S', USt, 200], ['H', LF, 1200]], 'Forderung uneinbringlich'),
          h2('Fremdwährungsforderungen und -verbindlichkeiten'),
          blatt('fremdwaehrung'),
          merke('Imparitätsprinzip: Kursverluste werden ausgewiesen, nicht realisierte Kursgewinne nicht.'),
        ],
      },
      {
        id: 'abgrenzung',
        sem: 7,
        title: 'Rechnungsabgrenzung',
        body: () => [
          h2('Aktive und passive Rechnungsabgrenzung'),
          tabelle([
            ['', 'Zahlung', 'Aufwand/Ertrag', 'Posten'],
            ['ARA', 'jetzt (Ausgabe)', 'nächstes Jahr', '2900 Aktive Rechnungsabgrenzungsposten (ARA)'],
            ['PRA', 'jetzt (Einnahme)', 'nächstes Jahr', '3900 Passive Rechnungsabgrenzungsposten (PRA)'],
          ]),
          blatt('abgrenzung'),
          buchung([['S', '2900 Aktive Rechnungsabgrenzungsposten (ARA)', 1800], ['H', '7400 Mietaufwand (Pachtaufwand)', 1800]], 'Miete für das Folgejahr abgrenzen'),
          buchung([['S', '4810 Mieterträge (Pachterträge)', 900], ['H', '3900 Passive Rechnungsabgrenzungsposten (PRA)', 900]], 'Im Voraus erhaltene Miete abgrenzen'),
        ],
      },
      {
        id: 'rueckstellungen',
        sem: 7,
        title: 'Rückstellungen',
        body: () => [
          definition('Rückstellung', 'Verbindlichkeit oder Verlust, der dem Grunde nach sicher oder wahrscheinlich, der Höhe oder dem Zeitpunkt nach aber ungewiss ist.'),
          h2('Arten'),
          ul('Rückstellungen für Abfertigungen und Pensionen', 'Steuerrückstellungen', 'Rückstellungen für Rechts- und Beratungsaufwand', 'Rückstellungen für nicht konsumierte Urlaube', 'Garantierückstellungen'),
          h2('Bildung, Verwendung, Auflösung'),
          buchung([['S', '7750 Rechts- & Beratungsaufwand', 2500], ['H', '3040 Rückstellungen für Rechts- und Beratungsaufwand', 2500]], 'Bildung: Kosten der Jahresabschlussprüfung'),
          buchung([['S', '3040 Rückstellungen für Rechts- und Beratungsaufwand', 2500], ['S', VSt, 500], ['H', LV, 3000]], 'Verwendung im Folgejahr'),
          merke('Ist die tatsächliche Rechnung niedriger, wird der Rest der Rückstellung ertragswirksam aufgelöst.'),
        ],
      },
      {
        id: 'jab-eu-pg',
        sem: 7,
        title: 'Jahresabschluss von Einzelunternehmen und Personengesellschaften',
        body: () => [
          h2('Bestandteile'),
          ul('Bilanz', 'Gewinn- und Verlustrechnung (staffelförmig, § 231 UGB)'),
          h2('Erfolgsermittlung'),
          p('Unternehmensrechtlicher Erfolg = Saldo der GuV.'),
          h2('Gewinnverteilung bei OG und KG'),
          blatt('gewinnverteilung'),
          buchung([['S', '9890 Gewinn- und Verlustrechnung', 66000], ['H', '3730 Gewinnverrechnung (Vollhafter/in)', 66000]], 'Gewinnzuweisung'),
          h2('Staffelförmige GuV (Gesamtkostenverfahren)'),
          ol('Umsatzerlöse', 'Bestandsveränderungen', 'sonstige betriebliche Erträge', 'Materialaufwand', 'Personalaufwand', 'Abschreibungen', 'sonstige betriebliche Aufwendungen', '= Betriebserfolg', '± Finanzerfolg', '= Ergebnis vor Steuern', '− Steuern vom Einkommen', '= Jahresüberschuss'),
        ],
      },
      {
        id: 'jab-gmbh',
        sem: 7,
        title: 'Jahresabschluss der kleinen GmbH',
        body: () => [
          h2('Größenklassen und Pflichten'),
          p('Kleine GmbHs sind nicht prüfungspflichtig (sofern nicht aufsichtsratspflichtig) und dürfen verkürzt offenlegen.'),
          merke('Offenlegung beim Firmenbuch spätestens neun Monate nach dem Bilanzstichtag.'),
          h2('Rücklagen nach UGB'),
          definition('Gebundene Kapitalrücklage', 'z. B. Agio bei Kapitalerhöhung.'),
          definition('Gesetzliche Rücklage', 'Große GmbHs müssen 5 % des Jahresüberschusses einstellen, bis 10 % des Stammkapitals erreicht sind.'),
          h2('Gewinnverwendung'),
          blatt('mwr'),
          buchung([['S', '8500 Körpersschaftssteuer', 18101], ['H', '3020 Rückstellungen für Körperschaftsteuer', 18101]], 'KöSt-Rückstellung'),
          h2('Anhang'),
          textfeld('Pflichtangaben im Anhang'),
        ],
      },
      {
        id: 'steuerlehre',
        sem: 8,
        title: 'Steuerlehre',
        body: () => [
          h2('Gliederung der Steuern'),
          tabelle([
            ['Gruppe', 'Beispiele'],
            ['Ertragsteuern', 'Einkommensteuer, Körperschaftsteuer, Kapitalertragsteuer'],
            ['Verkehrsteuern', 'Umsatzsteuer, Grunderwerbsteuer, Versicherungssteuer'],
            ['Sonstige Steuern und Abgaben', 'Grundsteuer, Kommunalsteuer, Gebühren'],
          ]),
          h2('Einkommensteuer'),
          p('Sieben Einkunftsarten; betriebliche Einkünfte (Land- und Forstwirtschaft, selbständige Arbeit, Gewerbebetrieb) und außerbetriebliche Einkünfte.'),
          h2('Beihilfenrecht'),
          p('Förderungen und Zuschüsse – Grundzüge und Auswirkungen auf die Bilanzierung.'),
          h2('Kommunikation mit dem Finanzamt'),
          ul('FinanzOnline', 'Bescheide und Fristen', 'Beschwerde: innerhalb eines Monats ab Zustellung'),
          textfeld('Notizen zum Abgabenverfahren'),
        ],
      },
      {
        id: 'mwr',
        sem: 8,
        title: 'Steuerlicher Erfolg: Mehr-Weniger-Rechnung',
        body: () => [
          h2('Vom unternehmensrechtlichen zum steuerlichen Gewinn'),
          blatt('mwr'),
          merke('Mehr-Weniger-Rechnung: Hinzurechnungen (steuerlich nicht abzugsfähig) und Kürzungen (steuerfrei) führen vom UGB-Ergebnis zur Bemessungsgrundlage.'),
          h2('Steuererklärungen'),
          ul('Körperschaftsteuererklärung K1', 'Einkommensteuererklärung E1 mit Beilagen', 'Umsatzsteuerjahreserklärung U1'),
        ],
      },
      {
        id: 'ifrs',
        sem: 8,
        title: 'Internationale Rechnungslegung (IFRS)',
        body: () => [
          h2('UGB und IFRS im Vergleich'),
          tabelle([
            ['', 'UGB', 'IFRS'],
            ['Ziel', 'Gläubigerschutz, Vorsicht', 'entscheidungsnützliche Information für Investor:innen'],
            ['Bewertung', 'Anschaffungskosten, Niederstwert', 'teilweise beizulegender Zeitwert (Fair Value)'],
            ['Rückstellungen', 'vorsichtig, eher höher', 'nur bei Wahrscheinlichkeit über 50 %'],
          ]),
          h2('Vertiefende Wiederholung'),
          aufgabe('Kontiere die folgenden Belege und bilde die Abschlussbuchungen.'),
          loesung(['']),
        ],
      },
    ],
  },

  /* ======================= V. JAHRGANG ======================= */
  {
    nr: 5,
    themen: [
      {
        id: 'analyse',
        sem: 9,
        title: 'Jahresabschlussanalyse und -kritik',
        body: () => [
          h2('Aufbereitung der Bilanz'),
          p('Die Bilanz wird zu einer Strukturbilanz verdichtet: Anlage- und Umlaufvermögen, Eigenkapital, lang- und kurzfristiges Fremdkapital.'),
          h2('Kennzahlen'),
          blatt('kennzahlen'),
          h2('URG-Kennzahlen'),
          merke('Reorganisationsbedarf wird vermutet, wenn die Eigenmittelquote unter 8 % und die fiktive Schuldentilgungsdauer über 15 Jahren liegt.'),
          h2('Interpretation'),
          textfeld('Stärken und Schwächen des Unternehmens'),
        ],
      },
      {
        id: 'controlling',
        sem: 9,
        title: 'Strategisches und operatives Controlling',
        body: () => [
          h2('Controlling'),
          definition('Controlling', 'Unterstützt die Unternehmensführung durch Planung, Steuerung, Kontrolle und Informationsversorgung.'),
          tabelle([
            ['', 'Strategisch', 'Operativ'],
            ['Zeithorizont', 'langfristig', 'kurzfristig (bis 1 Jahr)'],
            ['Ziel', 'Existenzsicherung, Erfolgspotenziale', 'Gewinn, Liquidität, Wirtschaftlichkeit'],
            ['Instrumente', 'SWOT, Portfolio, Balanced Scorecard', 'Budgets, Deckungsbeitragsrechnung, Kennzahlen'],
          ]),
          h2('Balanced Scorecard'),
          ul('Finanzperspektive', 'Kund:innenperspektive', 'Prozessperspektive', 'Lern- und Entwicklungsperspektive'),
        ],
      },
      {
        id: 'planung',
        sem: 9,
        title: 'Planungsrechnung und Budgetierung',
        body: () => [
          h2('Teilpläne'),
          ol('Absatzplan', 'Produktionsplan', 'Kostenplan', 'Erfolgsplan', 'Finanzplan', 'Planbilanz'),
          h2('Erfolgsplanung'),
          blatt('db'),
          h2('Finanzplanung'),
          blatt('finanzplan'),
        ],
      },
      {
        id: 'liquiditaet',
        sem: 9,
        title: 'Liquiditätsanalyse',
        body: () => [
          h2('Liquiditätsgrade'),
          formel('L_1 = \\frac{\\text{liquide Mittel}}{\\text{kurzfr. FK}} \\qquad L_2 = \\frac{\\text{liquide Mittel} + \\text{kurzfr. Forderungen}}{\\text{kurzfr. FK}}'),
          h2('Cashflow'),
          formel('CF = \\text{Jahresüberschuss} + \\text{AfA} + \\Delta\\,\\text{langfr. Rückstellungen}'),
          h2('Liquiditätsplanung'),
          blatt('finanzplan'),
        ],
      },
      {
        id: 'abweichung',
        sem: 9,
        title: 'Abweichungsanalyse',
        body: () => [
          h2('Flexible Plankostenrechnung'),
          blatt('plankosten'),
          formel('\\Delta V = K_{Ist} - K_{Soll} \\qquad \\Delta B = K_{Soll} - K_{verr}'),
          merke('Die Verbrauchsabweichung verantwortet die Kostenstelle; die Beschäftigungsabweichung entsteht durch Fixkosten bei geringerer Auslastung.'),
        ],
      },
      {
        id: 'matura',
        sem: 10,
        title: 'Wiederholung und Reife- und Diplomprüfung',
        body: () => [
          h2('Aufgabenstellung'),
          aufgabe(['']),
          h2('Lösungsweg'),
          loesung(['']),
          h2('Checkliste'),
          ul('Buchungssätze vollständig (inkl. USt/VSt)?', 'Rechenwege nachvollziehbar?', 'Ergebnisse interpretiert?', 'Fachbegriffe korrekt verwendet?'),
          textfeld('Typische Fehler'),
        ],
      },
    ],
  },
]

export const SEMESTER_LABEL = (sem: number) => `${sem}. Semester`

