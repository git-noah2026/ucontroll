import type { JSONContent } from '@tiptap/react'

// Kleine Bausteine, um Vorlagen als Editor-Inhalt zu beschreiben.
const text = (t: string): JSONContent => ({ type: 'text', text: t })
export const h2 = (t: string): JSONContent => ({ type: 'heading', attrs: { level: 2 }, content: [text(t)] })
export const p = (t = ''): JSONContent => (t ? { type: 'paragraph', content: [text(t)] } : { type: 'paragraph' })
export const ul = (...items: string[]): JSONContent => ({
  type: 'bulletList',
  content: items.map((i) => ({ type: 'listItem', content: [p(i)] })),
})
export const formel = (latex: string): JSONContent => ({ type: 'mathBlock', attrs: { latex } })
export const merke = (t: string): JSONContent => ({ type: 'merke', content: [p(t)] })
export const tkonto = (name: string, soll: [string, number][], haben: [string, number][]): JSONContent => ({
  type: 'tKonto',
  attrs: {
    name,
    soll: soll.map(([text, betrag]) => ({ text, betrag })),
    haben: haben.map(([text, betrag]) => ({ text, betrag })),
  },
})
export const buchung = (lines: ['S' | 'H', string, number][]): JSONContent => ({
  type: 'buchungssatz',
  attrs: { lines: lines.map(([seite, konto, betrag]) => ({ seite, konto, betrag })) },
})
export const breakeven = (fixkosten: number, preis: number, kv: number): JSONContent => ({
  type: 'breakEven',
  attrs: { fixkosten, preis, kv },
})
export const schema = (rows: [string, string][]): JSONContent => ({
  type: 'table',
  content: [
    {
      type: 'tableRow',
      content: [
        { type: 'tableHeader', content: [p('Position')] },
        { type: 'tableHeader', content: [p('Betrag / Satz')] },
      ],
    },
    ...rows.map(([a, b]) => ({
      type: 'tableRow',
      content: [
        { type: 'tableCell', content: [p(a)] },
        { type: 'tableCell', content: [p(b)] },
      ],
    })),
  ],
})

export interface Thema {
  id: string
  title: string
  /** Gliederung der neuen Notiz (ohne Titel). */
  body: () => JSONContent[]
}

export interface Jahrgang {
  nr: 1 | 2 | 3 | 4 | 5
  themen: Thema[]
}

const outline = (...sections: string[]) => () => sections.flatMap((s) => [h2(s), p()])

export const LEHRPLAN: Jahrgang[] = [
  {
    nr: 1,
    themen: [
      { id: 'belege', title: 'Belege & Buchführungspflichten', body: outline('Arten von Belegen', 'Belegkreislauf', 'Aufbewahrungspflicht', 'Buchführungsgrenzen (UGB / BAO)') },
      {
        id: 'ust',
        title: 'Umsatzsteuer',
        body: () => [
          h2('Grundprinzip'),
          p('Unternehmen verrechnen USt an Kund:innen und holen sich bezahlte Vorsteuer vom Finanzamt zurück.'),
          formel('\\text{Zahllast} = \\text{USt} - \\text{VSt}'),
          h2('Steuersätze'),
          ul('20 % Normalsteuersatz', '10 % ermäßigt (z. B. Lebensmittel, Bücher)', '13 % ermäßigt (z. B. Kunst, Tiere)'),
          h2('Umsatzsteuervoranmeldung (UVA)'),
          p(),
          merke('Die Zahllast ist bis zum 15. des zweitfolgenden Monats an das Finanzamt abzuführen.'),
        ],
      },
      { id: 'ea', title: 'Einnahmen-Ausgaben-Rechnung', body: outline('Wer darf E/A-Rechnung führen?', 'Zufluss-Abfluss-Prinzip', 'Ausnahmen (Anlagen, durchlaufende Posten)', 'Beispiel') },
      {
        id: 'bilanz',
        title: 'Bilanz & Bestandskonten',
        body: () => [
          h2('Aufbau der Bilanz'),
          formel('\\text{Aktiva} = \\text{Passiva}'),
          ul('Aktiva: Anlagevermögen, Umlaufvermögen', 'Passiva: Eigenkapital, Fremdkapital'),
          h2('Bestandskonten'),
          p('Aktivkonten nehmen im Soll zu, Passivkonten im Haben.'),
          tkonto('2800 Bank', [['AB', 5000], ['Kundenzahlung', 1200]], [['Lieferantenzahlung', 800]]),
          h2('Eröffnung und Abschluss'),
          p(),
        ],
      },
      {
        id: 'erfolg',
        title: 'Erfolgskonten & GuV',
        body: () => [
          h2('Aufwand und Ertrag'),
          p('Aufwandskonten (Klassen 5–7) buchen im Soll, Ertragskonten (Klasse 4) im Haben.'),
          h2('Gewinn- und Verlustrechnung'),
          formel('\\text{Gewinn} = \\text{Erträge} - \\text{Aufwendungen}'),
          h2('Abschluss über Eigenkapital'),
          p(),
        ],
      },
      {
        id: 'waren',
        title: 'Wareneinkauf & -verkauf',
        body: () => [
          h2('Wareneinkauf auf Ziel'),
          buchung([['S', '5010 Wareneinkauf', 1000], ['S', '2500 Vorsteuer', 200], ['H', '3300 Lieferverbindlichkeiten', 1200]]),
          h2('Rabatt, Skonto, Bezugskosten'),
          formel('\\text{EP} = \\text{LP} - \\text{Rabatt} - \\text{Skonto} + \\text{Bezugskosten}'),
          h2('Warenverkauf auf Ziel'),
          buchung([['S', '2000 Lieferforderungen', 2400], ['H', '4000 Handelswarenerlöse', 2000], ['H', '3500 Umsatzsteuer', 400]]),
          h2('Rücksendungen'),
          p(),
        ],
      },
      { id: 'zahlung', title: 'Zahlungsverkehr & Kassabuch', body: outline('Bar- und unbarer Zahlungsverkehr', 'Kassabuch führen', 'Bankauszüge buchen') },
    ],
  },
  {
    nr: 2,
    themen: [
      {
        id: 'anlagen',
        title: 'Anlagenbewertung & Abschreibung',
        body: () => [
          h2('Anschaffungskosten'),
          p('Kaufpreis − Preisnachlässe + Anschaffungsnebenkosten.'),
          h2('Lineare Abschreibung'),
          formel('\\text{AfA} = \\frac{\\text{AK}}{\\text{ND}}'),
          merke('Halbjahresregel: Wird die Anlage im 2. Halbjahr in Betrieb genommen, gibt es im ersten Jahr nur die halbe AfA.'),
          h2('Geringwertige Wirtschaftsgüter'),
          p(),
          h2('Anlagenverzeichnis'),
          p(),
        ],
      },
      {
        id: 'personal',
        title: 'Personalverrechnung',
        body: () => [
          h2('Vom Brutto zum Netto'),
          schema([['Bruttobezug', ''], ['− SV Dienstnehmer:in', ''], ['= LSt-Bemessungsgrundlage', ''], ['− Lohnsteuer', ''], ['= Nettobezug', '']]),
          h2('Lohnnebenkosten der Dienstgeber:in'),
          ul('SV-Dienstgeberanteil', 'Dienstgeberbeitrag (DB)', 'Zuschlag zum DB (DZ)', 'Kommunalsteuer (3 %)'),
          h2('Sonderzahlungen'),
          p(),
        ],
      },
      { id: 'ausland', title: 'Auslandsgeschäfte & Fremdwährung', body: outline('Innergemeinschaftlicher Erwerb', 'Innergemeinschaftliche Lieferung', 'Reverse Charge', 'Fremdwährungsumrechnung') },
      { id: 'abgrenzung', title: 'Rechnungsabgrenzungen & Rückstellungen', body: outline('Aktive Rechnungsabgrenzung', 'Passive Rechnungsabgrenzung', 'Rückstellungen bilden und auflösen') },
      { id: 'forderungen', title: 'Forderungsbewertung', body: outline('Zweifelhafte Forderungen', 'Einzelwertberichtigung', 'Pauschalwertberichtigung', 'Uneinbringliche Forderungen') },
      { id: 'jab-eu', title: 'Jahresabschluss Einzelunternehmen', body: outline('Abschlussarbeiten', 'Privatentnahmen & Privateinlagen', 'Ermittlung des Gewinns', 'Bilanz und GuV erstellen') },
    ],
  },
  {
    nr: 3,
    themen: [
      { id: 'kostenbegriffe', title: 'Grundlagen der Kostenrechnung', body: outline('Aufwand – Kosten – Ausgabe', 'Neutraler Aufwand & kalkulatorische Kosten', 'Einzel- und Gemeinkosten', 'Fixe und variable Kosten') },
      { id: 'bab', title: 'Betriebsabrechnungsbogen (BAB)', body: outline('Kostenstellen', 'Verteilung der Gemeinkosten', 'Zuschlagssätze berechnen') },
      {
        id: 'handelskalk',
        title: 'Kalkulation im Handel',
        body: () => [
          h2('Kalkulationsschema'),
          schema([['Einstandspreis', ''], ['+ Handlungskosten', '%'], ['= Selbstkosten', ''], ['+ Gewinn', '%'], ['= Nettoverkaufspreis', ''], ['+ USt', '20 %'], ['= Bruttoverkaufspreis', '']]),
          h2('Kennzahlen'),
          formel('HS = \\frac{VP - EP}{VP} \\cdot 100 \\qquad RA = \\frac{VP - EP}{EP} \\cdot 100'),
          h2('Rückwärts- und Differenzkalkulation'),
          p(),
        ],
      },
      { id: 'zuschlagskalk', title: 'Kalkulation in der Produktion', body: outline('Divisionskalkulation', 'Zuschlagskalkulation', 'Maschinenstundensatz') },
      {
        id: 'teilkosten',
        title: 'Teilkostenrechnung & Deckungsbeitrag',
        body: () => [
          h2('Deckungsbeitrag'),
          formel('db = p - k_v'),
          h2('Mehrstufige Deckungsbeitragsrechnung'),
          p(),
          h2('Preisuntergrenzen'),
          formel('PUG_{kurz} = k_v, \\qquad PUG_{lang} = k'),
          h2('Zusatzauftrag annehmen?'),
          p(),
        ],
      },
      {
        id: 'bep',
        title: 'Break-even-Analyse',
        body: () => [
          h2('Gewinnschwelle'),
          formel('x_{BEP} = \\frac{K_f}{p - k_v}'),
          breakeven(12000, 50, 30),
          merke('Unterhalb der Break-even-Menge entsteht Verlust, darüber Gewinn.'),
          h2('Sicherheitskoeffizient'),
          p(),
        ],
      },
      { id: 'jab-pg', title: 'Jahresabschluss Personengesellschaften', body: outline('OG und KG', 'Gewinnverteilung', 'Kapital- und Privatkonten der Gesellschafter:innen') },
    ],
  },
  {
    nr: 4,
    themen: [
      { id: 'jab-kg', title: 'Jahresabschluss Kapitalgesellschaften', body: outline('GmbH und AG', 'Körperschaftsteuer', 'Gewinnverwendung & Ausschüttung', 'Rücklagen und Bilanzgewinn') },
      {
        id: 'kennzahlen',
        title: 'Bilanzanalyse & Kennzahlen',
        body: () => [
          h2('Aufbereitung der Bilanz'),
          p(),
          h2('Rentabilität'),
          formel('EKR = \\frac{\\text{Gewinn}}{\\varnothing\\,EK} \\cdot 100'),
          h2('Finanzierung & Liquidität'),
          formel('EKQ = \\frac{EK}{GK} \\cdot 100'),
          h2('URG-Kennzahlen'),
          merke('Reorganisationsbedarf wird vermutet bei EK-Quote < 8 % und fiktiver Schuldentilgungsdauer > 15 Jahre.'),
        ],
      },
      { id: 'cashflow', title: 'Cashflow & Geldflussrechnung', body: outline('Direkte und indirekte Ermittlung', 'Cashflow aus Betriebs-, Investitions- und Finanzierungstätigkeit', 'Interpretation') },
      { id: 'plankosten', title: 'Plankostenrechnung & Abweichungen', body: outline('Starre und flexible Plankostenrechnung', 'Sollkosten', 'Verbrauchs- und Beschäftigungsabweichung') },
      { id: 'budget', title: 'Budgetierung', body: outline('Absatz- und Produktionsbudget', 'Erfolgsbudget', 'Finanzbudget', 'Planbilanz') },
    ],
  },
  {
    nr: 5,
    themen: [
      { id: 'controlling', title: 'Controlling-Instrumente', body: outline('Operatives vs. strategisches Controlling', 'Kennzahlensysteme', 'Balanced Scorecard', 'Berichtswesen') },
      {
        id: 'investition',
        title: 'Investitionsrechnung',
        body: () => [
          h2('Statische Verfahren'),
          ul('Kostenvergleich', 'Gewinnvergleich', 'Rentabilitätsrechnung', 'Amortisationsrechnung'),
          h2('Dynamische Verfahren'),
          formel('C_0 = -I_0 + \\sum_{t=1}^{n} \\frac{CF_t}{(1+i)^t}'),
          h2('Entscheidung'),
          p(),
        ],
      },
      { id: 'konzern', title: 'Konzernabschluss & IFRS', body: outline('Konsolidierungskreis', 'Kapitalkonsolidierung', 'Grundsätze der IFRS') },
      { id: 'steuern', title: 'Unternehmenssteuern', body: outline('Einkommensteuer', 'Körperschaftsteuer', 'Kapitalertragsteuer', 'Steuerliche Mehr-Weniger-Rechnung') },
      { id: 'matura', title: 'Vernetzte Maturaaufgaben', body: outline('Aufgabenstellung', 'Lösungsweg', 'Typische Fehler') },
    ],
  },
]
