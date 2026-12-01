import type { CellFmt, NumFmt, SheetData } from '../sheet/format'
import { cellKey } from '../sheet/engine'

/**
 * Rechenblatt-Vorlagen mit Excel-Logik.
 * Zelle = 'Wert' oder ['Wert', 'format'] – format: b, in (Eingabe), eur, pct, num, int, text, sum, total, l/c/r.
 * Gesetzliche Sätze und Grenzen sind Beispielwerte und als Eingabefelder markiert.
 */
type Spec = string | [string, string]
type Row = Spec[]

function parseFmt(s: string): CellFmt {
  const f: CellFmt = {}
  for (const t of s.split(',').map((x) => x.trim()).filter(Boolean)) {
    if (t === 'b') f.b = true
    else if (t === 'in') f.in = true
    else if (t === 'sum' || t === 'total') f.line = t
    else if (t === 'l' || t === 'c' || t === 'r') f.a = t
    else f.f = t as NumFmt
  }
  return f
}

export function buildSheet(title: string, widths: number[], rows: Row[]): SheetData {
  const cells: Record<string, string> = {}
  const fmt: Record<string, CellFmt> = {}
  let cols = widths.length
  rows.forEach((row, r) => {
    cols = Math.max(cols, row.length)
    row.forEach((spec, c) => {
      const [v, f] = typeof spec === 'string' ? [spec, ''] : spec
      if (v) cells[cellKey(r, c)] = v
      if (f) fmt[cellKey(r, c)] = parseFmt(f)
    })
  })
  return { title, rows: rows.length, cols, widths: Array.from({ length: cols }, (_, i) => widths[i] ?? 110), cells, fmt }
}

// Kurzschreibweisen
const I = (v: string, f = 'eur'): Spec => [v, `in,${f}`] // Eingabe
const H = (v: string, f = ''): Spec => [v, `b${f ? ',' + f : ''}`] // fett / Überschrift
const E = (v: string): Spec => [v, 'eur']
const P = (v: string): Spec => [v, 'pct']
const S = (v: string, f = 'eur'): Spec => [v, `b,sum,${f}`] // Zwischensumme
const T = (v: string, f = 'eur'): Spec => [v, `b,total,${f}`] // Endergebnis
const hdr = (...xs: string[]): Row => xs.map((x, i) => [x, i === 0 ? 'b' : 'b,r'] as Spec)

export interface SheetPreset {
  id: string
  title: string
  jahrgang: 1 | 2 | 3 | 4 | 5
  build: () => SheetData
}

/* ---------- Abschreibung ---------- */

function afaPlan(): SheetData {
  const rows: Row[] = [
    ['Anlagegut', I('LKW', 'text')],
    ['Anschaffungskosten (netto)', I('48000')],
    ['Nutzungsdauer in Jahren', I('8', 'int')],
    ['Inbetriebnahme im Monat (1–12)', I('9', 'int')],
    ['Methode (linear / degressiv)', I('linear', 'text')],
    ['Satz degressiv (höchstens 30 %)', I('30%', 'pct')],
    ['Jahres-AfA linear', E('=B2/B3')],
    ['Halbjahres-AfA im 1. Jahr?', '=WENN(B4>6;"ja – Inbetriebnahme im 2. Halbjahr";"nein – volle Jahres-AfA")'],
    [],
    hdr('Jahr', 'Buchwert 1.1.', 'AfA', 'Buchwert 31.12.'),
  ]
  // Jahre 1–11 (Zeilen 11–21)
  for (let i = 0; i < 11; i++) {
    const r = 11 + i
    const afa = `=MIN(B${r};WENN($B$5="degressiv";MAX(B${r}*$B$6;B${r}/MAX(1;$B$3-A${r}+1+WENN($B$4>6;0,5;0)));$B$7)*WENN(UND(A${r}=1;$B$4>6);0,5;1))`
    rows.push([i === 0 ? ['1', 'int,c'] : [`=A${r - 1}+1`, 'int,c'], E(i === 0 ? '=B2' : `=D${r - 1}`), E(afa), E(`=B${r}-C${r}`)])
  }
  rows.push([H('Summe AfA'), '', S('=SUMME(C11:C21)'), ''])
  return buildSheet('Abschreibungsplan', [250, 130, 130, 140], rows)
}

function anlagenabgang(): SheetData {
  return buildSheet('Ausscheiden einer Anlage', [330, 140], [
    ['Anschaffungskosten', I('30000')],
    ['kumulierte AfA bis Ende Vorjahr', I('22500')],
    ['AfA im Jahr des Ausscheidens', I('1875')],
    [H('Buchwert im Abgangszeitpunkt'), S('=B1-B2-B3')],
    ['Verkaufserlös netto', I('6000')],
    [H('Gewinn (+) / Verlust (−) aus dem Abgang'), T('=B5-B4')],
    ['Ergebnis', '=WENN(B6>=0;"Ertrag aus dem Anlagenabgang";"Verlust aus dem Anlagenabgang (7830)")'],
  ])
}

/* ---------- Personalverrechnung ---------- */

function gehalt(): SheetData {
  const stufen: [string, string, string][] = [
    ['0', '13308', '0%'],
    ['=C15', '21617', '20%'],
    ['=C16', '35836', '30%'],
    ['=C17', '69166', '40%'],
    ['=C18', '103072', '48%'],
    ['=C19', '1000000', '50%'],
    ['=C20', '999999999', '55%'],
  ]
  return buildSheet('Gehaltsabrechnung', [270, 115, 115, 70, 115], [
    /* 1 */ [H('Laufender Bezug (Monat)'), '', ['Sätze & Grenzen: Beispielwerte, bitte prüfen', 'text']],
    /* 2 */ ['Bruttogehalt', I('3200')],
    /* 3 */ ['Überstunden, Zulagen, Zuschläge', I('0')],
    /* 4 */ ['Sachbezug (z. B. Firmen-Pkw)', I('0')],
    /* 5 */ [H('Bruttobezug'), S('=SUMME(B2:B4)')],
    /* 6 */ [],
    /* 7 */ ['SV-Satz Dienstnehmer:in', I('18,07%', 'pct')],
    /* 8 */ ['Höchstbeitragsgrundlage (Monat)', I('6450')],
    /* 9 */ ['SV-Beitragsgrundlage', E('=MIN(B5;B8)')],
    /* 10 */ ['− SV-Dienstnehmeranteil', E('=RUNDEN(B9*B7;2)')],
    /* 11 */ ['− Freibeträge (z. B. Pendlerpauschale)', I('0')],
    /* 12 */ [H('= LSt-Bemessungsgrundlage'), S('=B5-B10-B11')],
    /* 13 */ [],
    /* 14 */ hdr('Lohnsteuertarif (Jahreswerte)', 'von', 'bis', 'Satz', 'Steuer'),
    ...stufen.map(([von, bis, satz], i): Row => {
      const r = 15 + i
      return [`Tarifstufe ${i + 1}`, [von, i === 0 ? 'in,eur' : 'eur'], I(bis), I(satz, 'pct'), E(`=MAX(0;MIN($B$22;C${r})-B${r})*D${r}`)]
    }),
    /* 22 */ ['Jahres-Bemessungsgrundlage (× 12)', E('=B12*12')],
    /* 23 */ ['Tarifsteuer pro Jahr', E('=SUMME(E15:E21)')],
    /* 24 */ ['− Verkehrsabsetzbetrag pro Jahr', I('487')],
    /* 25 */ [H('Lohnsteuer (Monat)'), S('=RUNDEN(MAX(0;B23-B24)/12;2)')],
    /* 26 */ [],
    /* 27 */ ['Bruttobezug', E('=B5')],
    /* 28 */ ['− SV-Dienstnehmeranteil', E('=B10')],
    /* 29 */ ['− Lohnsteuer', E('=B25')],
    /* 30 */ [H('= Nettobezug'), S('=B27-B28-B29')],
    /* 31 */ ['− Sachbezug (wird nicht ausbezahlt)', E('=B4')],
    /* 32 */ [H('= Auszahlungsbetrag'), T('=B30-B31')],
    /* 33 */ [],
    /* 34 */ hdr('Lohnnebenkosten Dienstgeber:in', 'Satz', 'Betrag'),
    /* 35 */ ['SV-Dienstgeberanteil (von SV-Grundlage)', I('20,98%', 'pct'), E('=RUNDEN(B9*B35;2)')],
    /* 36 */ ['Betriebliche Vorsorge (BV)', I('1,53%', 'pct'), E('=RUNDEN(B5*B36;2)')],
    /* 37 */ ['Dienstgeberbeitrag (DB)', I('3,7%', 'pct'), E('=RUNDEN(B5*B37;2)')],
    /* 38 */ ['Zuschlag zum DB (DZ, je Bundesland)', I('0,36%', 'pct'), E('=RUNDEN(B5*B38;2)')],
    /* 39 */ ['Kommunalsteuer', I('3%', 'pct'), E('=RUNDEN(B5*B39;2)')],
    /* 40 */ [H('Personalaufwand gesamt'), '', T('=B5+SUMME(C35:C39)')],
  ])
}

function sonderzahlung(): SheetData {
  return buildSheet('Sonderzahlung (13./14. Bezug)', [330, 140], [
    ['Sonderzahlung (z. B. Urlaubszuschuss)', I('3200')],
    ['SV-Satz für Sonderzahlungen (DN)', I('17,07%', 'pct')],
    ['− SV-Dienstnehmeranteil', E('=RUNDEN(B1*B2;2)')],
    ['Freibetrag (einmal pro Jahr)', I('620')],
    ['LSt-Bemessungsgrundlage', E('=MAX(0;B1-B3-B4)')],
    ['fester Steuersatz (1. Stufe)', I('6%', 'pct')],
    ['− Lohnsteuer', E('=RUNDEN(B5*B6;2)')],
    [H('= Netto-Sonderzahlung'), T('=B1-B3-B7')],
  ])
}

/* ---------- Umsatzsteuer, E/A, Buchführung ---------- */

function uva(): SheetData {
  return buildSheet('Umsatzsteuervoranmeldung', [320, 140, 80, 130], [
    hdr('Umsatzsteuer', 'Bemessungsgrundlage', 'Satz', 'Steuer'),
    ['Lieferungen und Leistungen 20 %', I('24000'), I('20%', 'pct'), E('=B2*C2')],
    ['Lieferungen und Leistungen 10 %', I('3000'), I('10%', 'pct'), E('=B3*C3')],
    ['Lieferungen und Leistungen 13 %', I('0'), I('13%', 'pct'), E('=B4*C4')],
    ['Innergemeinschaftlicher Erwerb (Erwerbsteuer)', I('5000'), I('20%', 'pct'), E('=B5*C5')],
    [H('Umsatzsteuer gesamt'), '', '', S('=SUMME(D2:D5)')],
    [],
    ['Vorsteuer aus Eingangsrechnungen', '', '', I('2800')],
    ['Vorsteuer aus ig. Erwerb', '', '', E('=D5')],
    ['Einfuhrumsatzsteuer', '', '', I('0')],
    [H('Vorsteuer gesamt'), '', '', S('=SUMME(D8:D10)')],
    [],
    [H('Zahllast (+) / Gutschrift (−)'), '', '', T('=D6-D11')],
    ['Fälligkeit', '=WENN(D13>0;"am 15. des zweitfolgenden Monats";"Gutschrift am Abgabenkonto")'],
  ])
}

function eaRechnung(): SheetData {
  return buildSheet('Einnahmen-Ausgaben-Rechnung', [300, 130, 220], [
    hdr('Position', 'Betrag (netto)'),
    [H('Betriebseinnahmen')],
    ['Erlöse', I('62000')],
    ['Sonstige Betriebseinnahmen', I('1500')],
    [H('Summe Betriebseinnahmen'), S('=SUMME(B3:B4)')],
    [H('Betriebsausgaben')],
    ['Wareneinkauf', I('21000')],
    ['Miete', I('9600')],
    ['Telefon und Internet', I('900')],
    ['Sonstige Betriebsausgaben', I('2400')],
    ['Abschreibung (AfA)', I('2000'), 'aus dem Anlagenverzeichnis'],
    [H('Summe Betriebsausgaben'), S('=SUMME(B7:B11)')],
    [],
    [H('Gewinn (+) / Verlust (−)'), T('=B5-B12')],
  ])
}

function saldenbilanz(): SheetData {
  const k: [string, string, string][] = [
    ['0600 Betriebs- und Geschäftsausstattung', '25000', '0'],
    ['2700 Kassa', '3000', '2200'],
    ['2800 Bank', '40000', '31000'],
    ['3300 Lieferverbindlichkeiten', '12000', '18000'],
    ['4000 Handelswarenerlöse', '0', '52000'],
    ['5000 Handelswareneinsatz', '30000', '0'],
    ['9000 Kapital', '0', '6800'],
  ]
  return buildSheet('Summen- und Saldenbilanz', [270, 110, 110, 110, 110], [
    hdr('Konto', 'Soll-Summe', 'Haben-Summe', 'Saldo Soll', 'Saldo Haben'),
    ...k.map(([n, s, h], i): Row => [n, I(s), I(h), E(`=MAX(0;B${i + 2}-C${i + 2})`), E(`=MAX(0;C${i + 2}-B${i + 2})`)]),
    [H('Summe'), S('=SUMME(B2:B8)'), S('=SUMME(C2:C8)'), S('=SUMME(D2:D8)'), S('=SUMME(E2:E8)')],
    ['Kontrolle', '=WENN(B9=C9;"Summen stimmen";"Summen-Differenz!")', '', '=WENN(D9=E9;"Salden stimmen";"Salden-Differenz!")'],
  ])
}

function kfz(): SheetData {
  return buildSheet('Pkw – Privatanteil', [320, 130], [
    ['Kfz-Betriebskosten (Jahr)', I('6000')],
    ['AfA Pkw (Jahr)', I('5000')],
    ['sonstige Pkw-Kosten (Versicherung, Steuer)', I('1400')],
    [H('Pkw-Kosten gesamt'), S('=SUMME(B1:B3)')],
    ['Privatanteil (lt. Fahrtenbuch)', I('30%', 'pct')],
    [H('Privatanteil (Entnahme)'), T('=RUNDEN(B4*B5;2)')],
  ])
}

function wertpapiere(): SheetData {
  return buildSheet('Wertpapierabrechnung', [330, 140], [
    [H('Aktienkauf')],
    ['Stück', I('100', 'int')],
    ['Kurs je Aktie', I('42,5')],
    ['Kurswert', E('=B2*B3')],
    ['Provisionssatz', I('0,5%', 'pct')],
    ['+ Provision (mindestens 15 €)', E('=MAX(15;B4*B5)')],
    ['+ sonstige Spesen', I('5')],
    [H('= Anschaffungskosten (Belastung)'), T('=B4+B6+B7')],
    [],
    [H('Anleihekauf')],
    ['Nominale', I('10000')],
    ['Kurs in %', I('98,5%', 'pct')],
    ['Kupon (Zinssatz p. a.)', I('3%', 'pct')],
    ['Tage seit dem letzten Kupontermin', I('120', 'int')],
    ['Kurswert', E('=B11*B12')],
    ['+ Stückzinsen (act/365)', E('=RUNDEN(B11*B13*B14/365;2)')],
    ['+ Spesen', I('25')],
    [H('= Belastung'), T('=B15+B16+B17')],
  ])
}

function wirtschaftlichesRechnen(): SheetData {
  return buildSheet('Wirtschaftliches Rechnen', [340, 140], [
    [H('Zinsenrechnung (kaufmännisch, 360 Tage)')],
    ['Kapital', I('12000')],
    ['Zinssatz p. a.', I('3,5%', 'pct')],
    ['Tage', I('75', 'int')],
    [H('Zinsen'), T('=RUNDEN(B2*B3*B4/360;2)')],
    [],
    [H('Prozentrechnung')],
    ['Grundwert', I('2400')],
    ['Prozentsatz', I('15%', 'pct')],
    ['Prozentwert', E('=B8*B9')],
    ['vermehrter Grundwert', E('=B8+B10')],
    ['verminderter Grundwert', E('=B8-B10')],
    [],
    [H('Im Hundert: Brutto → Netto')],
    ['Bruttobetrag', I('1440')],
    ['USt-Satz', I('20%', 'pct')],
    ['Nettobetrag', E('=B15/(1+B16)')],
    ['enthaltene Umsatzsteuer', E('=B15-B17')],
    [],
    [H('Währungsumrechnung (Mengennotierung)')],
    ['Betrag in EUR', I('5000')],
    ['Kurs (Fremdwährung je 1 EUR)', I('1,085', 'auto')],
    ['Betrag in Fremdwährung', ['=B21*B22', 'num']],
    ['zurück in EUR', E('=B23/B22')],
  ])
}

/* ---------- Kostenrechnung ---------- */

function handelskalk(): SheetData {
  return buildSheet('Handelskalkulation', [300, 90, 130], [
    hdr('Kalkulationsschema', 'Satz', 'Betrag'),
    ['Listeneinkaufspreis netto', '', I('100')],
    ['− Liefererrabatt', I('10%', 'pct'), E('=C2*B3')],
    [H('= Zieleinkaufspreis'), '', S('=C2-C3')],
    ['− Liefererskonto', I('2%', 'pct'), E('=C4*B5')],
    [H('= Bareinkaufspreis'), '', S('=C4-C5')],
    ['+ Bezugskosten', '', I('5')],
    [H('= Einstandspreis'), '', S('=C6+C7')],
    ['+ Handlungskosten (Regie)', I('25%', 'pct'), E('=C8*B9')],
    [H('= Selbstkosten'), '', S('=C8+C9')],
    ['+ Gewinn', I('10%', 'pct'), E('=C10*B11')],
    [H('= Barverkaufspreis'), '', S('=C10+C11')],
    ['+ Kundenskonto (im Hundert)', I('2%', 'pct'), E('=C12/(1-B13)*B13')],
    [H('= Zielverkaufspreis'), '', S('=C12+C13')],
    ['+ Kundenrabatt (im Hundert)', I('5%', 'pct'), E('=C14/(1-B15)*B15')],
    [H('= Listenverkaufspreis netto'), '', S('=C14+C15')],
    ['+ Umsatzsteuer', I('20%', 'pct'), E('=C16*B17')],
    [H('= Listenverkaufspreis brutto'), '', T('=C16+C17')],
    [],
    ['Kalkulationszuschlag (auf den Einstandspreis)', '', P('=(C16-C8)/C8')],
    ['Handelsspanne (vom Listenverkaufspreis)', '', P('=(C16-C8)/C16')],
    ['Kalkulationsfaktor', '', ['=C16/C8', 'num']],
  ])
}

function differenzkalk(): SheetData {
  return buildSheet('Differenzkalkulation', [300, 90, 130], [
    hdr('Position', 'Satz', 'Betrag'),
    ['Einstandspreis', '', I('80')],
    ['+ Handlungskosten', I('25%', 'pct'), E('=C2*B3')],
    [H('= Selbstkosten'), '', S('=C2+C3')],
    [],
    ['Listenverkaufspreis netto (vom Markt)', '', I('135')],
    ['− Kundenrabatt', I('5%', 'pct'), E('=C6*B7')],
    [H('= Zielverkaufspreis'), '', S('=C6-C7')],
    ['− Kundenskonto', I('2%', 'pct'), E('=C8*B9')],
    [H('= Barverkaufspreis'), '', S('=C8-C9')],
    [],
    [H('Gewinn (+) / Verlust (−)'), P('=WENNFEHLER(C12/C4;0)'), T('=C10-C4')],
    ['Entscheidung', '=WENN(C12>=0;"Marktpreis deckt die Selbstkosten";"Marktpreis deckt die Selbstkosten nicht")'],
  ])
}

function bab(): SheetData {
  const gk: [string, string, string, string, string][] = [
    ['Hilfslöhne', '2000', '12000', '1500', '1000'],
    ['Gehälter', '3000', '4000', '18000', '9000'],
    ['Energie', '500', '4500', '400', '300'],
    ['Abschreibungen (kalkulatorisch)', '1000', '8000', '1200', '800'],
    ['Sonstige Gemeinkosten', '600', '2500', '2900', '1900'],
  ]
  return buildSheet('Betriebsabrechnungsbogen (BAB)', [210, 100, 100, 100, 100, 100], [
    hdr('Gemeinkostenart', 'Summe', 'Material', 'Fertigung', 'Verwaltung', 'Vertrieb'),
    ...gk.map(([n, ...v], i): Row => [n, E(`=SUMME(C${i + 2}:F${i + 2})`), ...v.map((x) => I(x))]),
    [H('Summe Gemeinkosten'), S('=SUMME(B2:B6)'), S('=SUMME(C2:C6)'), S('=SUMME(D2:D6)'), S('=SUMME(E2:E6)'), S('=SUMME(F2:F6)')],
    [],
    ['Zuschlagsbasis', '', ['Fertigungsmaterial', 'r'], ['Fertigungslöhne', 'r'], ['Herstellkosten', 'r'], ['Herstellkosten', 'r']],
    ['Basis (Betrag)', '', I('40000'), I('30000'), E('=C10+C7+D10+D7'), E('=E10')],
    [H('Zuschlagssatz'), '', [`=C7/C10`, 'b,pct'], ['=D7/D10', 'b,pct'], ['=E7/E10', 'b,pct'], ['=F7/F10', 'b,pct']],
  ])
}

function zuschlagskalk(): SheetData {
  return buildSheet('Zuschlagskalkulation', [300, 90, 130], [
    hdr('Kostenträgerstückrechnung', 'Zuschlag', 'Betrag'),
    ['Fertigungsmaterial (FM)', '', I('120')],
    ['+ Materialgemeinkosten (MGK)', I('12%', 'pct'), E('=C2*B3')],
    [H('= Materialkosten'), '', S('=C2+C3')],
    ['Fertigungslöhne (FL)', '', I('80')],
    ['+ Fertigungsgemeinkosten (FGK)', I('150%', 'pct'), E('=C5*B6')],
    ['+ Sondereinzelkosten der Fertigung', '', I('0')],
    [H('= Fertigungskosten'), '', S('=C5+C6+C7')],
    [H('= Herstellkosten'), '', S('=C4+C8')],
    ['+ Verwaltungsgemeinkosten', I('10%', 'pct'), E('=C9*B10')],
    ['+ Vertriebsgemeinkosten', I('8%', 'pct'), E('=C9*B11')],
    ['+ Sondereinzelkosten des Vertriebs', '', I('0')],
    [H('= Selbstkosten'), '', S('=C9+C10+C11+C12')],
    ['+ Gewinn', I('15%', 'pct'), E('=C13*B14')],
    [H('= Nettoverkaufspreis'), '', T('=C13+C14')],
  ])
}

function aequivalenz(): SheetData {
  const s: [string, string, string][] = [
    ['Sorte A', '1000', '1'],
    ['Sorte B', '2000', '1,2'],
    ['Sorte C', '1500', '0,8'],
  ]
  return buildSheet('Divisions- und Äquivalenzziffernkalkulation', [180, 90, 110, 130, 110, 120], [
    ['Gesamtkosten der Periode', I('90000')],
    [],
    hdr('Sorte', 'Menge', 'Äquivalenzziffer', 'Rechnungseinheiten', 'Stückkosten', 'Kosten der Sorte'),
    ...s.map(([n, m, z], i): Row => {
      const r = i + 4
      return [n, I(m, 'int'), I(z, 'auto'), [`=B${r}*C${r}`, 'num'], E(`=C${r}*$B$8`), E(`=B${r}*E${r}`)]
    }),
    [H('Summe'), S('=SUMME(B4:B6)', 'int'), '', S('=SUMME(D4:D6)', 'num'), '', S('=SUMME(F4:F6)')],
    ['Kosten je Rechnungseinheit', E('=B1/D7')],
  ])
}

function kostenarten(): SheetData {
  const z: [string, string, string, string][] = [
    ['Materialaufwand', '80000', '0', '0'],
    ['Personalaufwand', '120000', '0', '0'],
    ['Abschreibungen (bilanziell → kalkulatorisch)', '20000', '0', '4000'],
    ['Zinsaufwand (→ kalkulatorische Zinsen)', '6000', '0', '3000'],
    ['Sonstiger betrieblicher Aufwand', '30000', '5000', '0'],
    ['Kalkulatorischer Unternehmerlohn', '0', '0', '36000'],
    ['Kalkulatorische Miete', '0', '0', '12000'],
  ]
  return buildSheet('Überleitung Aufwand → Kosten', [280, 110, 110, 110, 110], [
    hdr('Position', 'Aufwand lt. GuV', '− neutraler Aufwand', '± kalk. Korrektur', '= Kosten'),
    ...z.map(([n, a, ne, k], i): Row => [n, I(a), I(ne), I(k), E(`=B${i + 2}-C${i + 2}+D${i + 2}`)]),
    [H('Summe'), S('=SUMME(B2:B8)'), S('=SUMME(C2:C8)'), S('=SUMME(D2:D8)'), T('=SUMME(E2:E8)')],
  ])
}

function betriebserfolg(): SheetData {
  return buildSheet('Betriebserfolg und Unternehmenserfolg', [380, 140], [
    ['Nettoerlöse (Leistungen)', I('500000')],
    ['− Selbstkosten des Umsatzes', I('430000')],
    [H('= Betriebserfolg (KLR)'), S('=B1-B2')],
    ['+ neutrale Erträge', I('8000')],
    ['− neutrale Aufwendungen', I('5000')],
    ['+ kalkulatorische Kosten über Aufwand (Zusatz-/Anderskosten)', I('55000')],
    [H('= Unternehmenserfolg (lt. GuV)'), T('=B3+B4-B5+B6')],
  ])
}

function dbRechnung(): SheetData {
  return buildSheet('Deckungsbeitragsrechnung', [260, 115, 115, 115, 130], [
    hdr('', 'Produkt A', 'Produkt B', 'Produkt C', 'Gesamt'),
    ['Absatzmenge (Stück)', I('1000', 'int'), I('800', 'int'), I('1500', 'int'), ['=SUMME(B2:D2)', 'int']],
    ['Nettoverkaufspreis p', I('50'), I('80'), I('30')],
    ['variable Stückkosten kᵥ', I('30'), I('55'), I('22')],
    [H('Deckungsbeitrag je Stück db'), S('=B3-B4'), S('=C3-C4'), S('=D3-D4')],
    ['Deckungsbeitrag gesamt DB', E('=B5*B2'), E('=C5*C2'), E('=D5*D2'), E('=SUMME(B6:D6)')],
    ['− Fixkosten', '', '', '', I('40000')],
    [H('= Betriebserfolg'), '', '', '', T('=E6-E7')],
    [],
    ['DB-Faktor (db / p)', P('=B5/B3'), P('=C5/C3'), P('=D5/D3')],
    ['Anteil am Gesamt-DB', P('=B6/$E$6'), P('=C6/$E$6'), P('=D6/$E$6')],
    ['Umsatz', E('=B2*B3'), E('=C2*C3'), E('=D2*D3'), E('=SUMME(B12:D12)')],
    ['Break-even-Umsatz', '', '', '', E('=E7/(E6/E12)')],
    ['Sicherheitskoeffizient', '', '', '', P('=(E12-E13)/E12')],
  ])
}

function zusatzauftrag(): SheetData {
  return buildSheet('Zusatzauftrag & Preisuntergrenze', [330, 140], [
    ['angebotener Preis je Stück', I('26')],
    ['variable Stückkosten kᵥ', I('22')],
    ['Menge des Zusatzauftrags', I('500', 'int')],
    ['freie Kapazität (Stück)', I('800', 'int')],
    ['zusätzliche Fixkosten', I('0')],
    [H('Deckungsbeitrag des Zusatzauftrags'), S('=(B1-B2)*B3-B5')],
    ['kurzfristige Preisuntergrenze', E('=B2+B5/B3')],
    [H('Entscheidung'), '=WENN(B3>B4;"ablehnen – Kapazität reicht nicht";WENN(B6>0;"annehmen – zusätzlicher Deckungsbeitrag";"ablehnen – kein positiver Deckungsbeitrag"))'],
  ])
}

/* ---------- Jahresabschluss & Bewertung ---------- */

function forderungen(): SheetData {
  return buildSheet('Forderungsbewertung', [360, 140], [
    [H('Einzelwertberichtigung (EWB)')],
    ['zweifelhafte Forderung (brutto)', I('6000')],
    ['USt-Satz', I('20%', 'pct')],
    ['Forderung netto', E('=B2/(1+B3)')],
    ['erwarteter Ausfall', I('60%', 'pct')],
    [H('Einzelwertberichtigung'), T('=RUNDEN(B4*B5;2)')],
    [],
    [H('Pauschalwertberichtigung (PWB)')],
    ['Forderungen am Stichtag gesamt (brutto)', I('120000')],
    ['− davon einzelwertberichtigt (brutto)', E('=B2')],
    ['= pauschal zu bewerten (brutto)', E('=B9-B10')],
    ['netto', E('=B11/(1+B3)')],
    ['Pauschalsatz (Erfahrungswert)', I('2%', 'pct')],
    [H('PWB neu'), S('=RUNDEN(B12*B13;2)')],
    ['PWB bisher (Vorjahr)', I('1500')],
    [H('Zuweisung (+) / Auflösung (−)'), T('=B14-B15')],
  ])
}

function abgrenzung(): SheetData {
  return buildSheet('Rechnungsabgrenzung', [340, 140, 260], [
    ['Betrag (netto)', I('2400')],
    ['Zeitraum beginnt im Monat (1–12)', I('10', 'int')],
    ['Dauer in Monaten', I('12', 'int')],
    ['Monate im laufenden Jahr', ['=MIN(B3;13-B2)', 'int']],
    ['Monate im Folgejahr', ['=B3-B4', 'int']],
    [H('Abgrenzungsbetrag'), T('=RUNDEN(B1*B5/B3;2)')],
    ['Ausgabe oder Einnahme?', I('Ausgabe', 'text'), 'Ausgabe → ARA, Einnahme → PRA'],
    ['Bilanzposten', '=WENN(B7="Einnahme";"Passive Rechnungsabgrenzung (3900)";"Aktive Rechnungsabgrenzung (2900)")'],
  ])
}

function fremdwaehrung(): SheetData {
  return buildSheet('Fremdwährungsbewertung', [360, 140], [
    [H('Fremdwährungsforderung')],
    ['Betrag in Fremdwährung (z. B. USD)', I('10000', 'num')],
    ['Kurs bei Entstehung (USD je 1 EUR)', I('1,10', 'auto')],
    ['Kurs am Bilanzstichtag (USD je 1 EUR)', I('1,15', 'auto')],
    ['Buchwert in EUR', E('=B2/B3')],
    ['Stichtagswert in EUR', E('=B2/B4')],
    [H('Bilanzansatz (Niederstwertprinzip)'), S('=MIN(B5;B6)')],
    ['Kursverlust (7815)', E('=B5-B7')],
    [],
    [H('Fremdwährungsverbindlichkeit')],
    ['Betrag in Fremdwährung', I('8000', 'num')],
    ['Kurs bei Entstehung', I('1,10', 'auto')],
    ['Kurs am Bilanzstichtag', I('1,05', 'auto')],
    ['Buchwert in EUR', E('=B11/B12')],
    ['Stichtagswert in EUR', E('=B11/B13')],
    [H('Bilanzansatz (Höchstwertprinzip)'), S('=MAX(B14;B15)')],
    ['Kursverlust (7815)', E('=B16-B14')],
  ])
}

function vorratsbewertung(): SheetData {
  return buildSheet('Vorratsbewertung (gewogener Durchschnitt)', [260, 100, 120, 130], [
    hdr('Bewegung', 'Menge', 'Preis', 'Wert'),
    ['Anfangsbestand', I('200', 'int'), I('12'), E('=B2*C2')],
    ['Zugang 1', I('300', 'int'), I('12,5'), E('=B3*C3')],
    ['Zugang 2', I('500', 'int'), I('13,2'), E('=B4*C4')],
    ['Zugang 3', I('0', 'int'), I('0'), E('=B5*C5')],
    [H('Summe / Durchschnittspreis'), S('=SUMME(B2:B5)', 'int'), S('=WENNFEHLER(D6/B6;0)'), S('=SUMME(D2:D5)')],
    ['Endbestand lt. Inventur', I('250', 'int')],
    ['Stichtagspreis (Wiederbeschaffung)', '', I('12,8')],
    [H('Bewertung Endbestand (Niederstwert)'), ['=B7', 'int'], E('=MIN(C6;C8)'), T('=B9*C9')],
    ['Verbrauch / Wareneinsatz (Wert)', '', '', E('=D6-D9')],
  ])
}

function gewinnverteilung(): SheetData {
  return buildSheet('Gewinnverteilung OG/KG', [300, 130, 130, 130], [
    hdr('', 'Gesellschafter:in A', 'Gesellschafter:in B', 'Summe'),
    ['Kapitalanteil', I('100000'), I('50000'), E('=B2+C2')],
    ['Gewinn des Jahres', '', '', I('66000')],
    ['Satz Kapitalverzinsung', I('4%', 'pct')],
    ['Kapitalverzinsung', E('=B2*$B$4'), E('=C2*$B$4'), E('=B5+C5')],
    ['Arbeitsentgelt (Vorweggewinn)', I('12000'), I('0'), E('=B6+C6')],
    ['Restgewinn', '', '', E('=D3-D5-D6')],
    ['Verteilungsschlüssel Rest (z. B. Köpfe)', I('1', 'auto'), I('1', 'auto'), ['=B8+C8', 'auto']],
    ['Anteil am Restgewinn', E('=$D$7*B8/$D$8'), E('=$D$7*C8/$D$8'), E('=B9+C9')],
    [H('Gewinnanteil gesamt'), T('=B5+B6+B9'), T('=C5+C6+C9'), T('=B10+C10')],
  ])
}

function mwr(): SheetData {
  return buildSheet('Mehr-Weniger-Rechnung & KöSt', [400, 140], [
    ['Unternehmensrechtliches Ergebnis vor KöSt', I('80000')],
    [H('+ steuerlich nicht abzugsfähig')],
    ['50 % des Repräsentationsaufwands', I('1200')],
    ['Strafen, nicht abzugsfähige Spenden', I('500')],
    ['Unterschied unternehmens- vs. steuerrechtliche AfA', I('0')],
    [H('− steuerfrei / gekürzt')],
    ['Beteiligungserträge (§ 10 KStG)', I('3000')],
    ['sonstige Kürzungen', I('0')],
    [H('= steuerlicher Gewinn'), S('=B1+SUMME(B3:B5)-SUMME(B7:B8)')],
    ['KöSt-Satz', I('23%', 'pct')],
    ['Mindest-KöSt pro Jahr (GmbH)', I('500')],
    [H('Körperschaftsteuer'), T('=RUNDEN(MAX(B9*B10;B11);2)')],
    ['Jahresüberschuss nach KöSt', E('=B1-B12')],
  ])
}

/* ---------- Analyse & Controlling ---------- */

function kennzahlen(): SheetData {
  return buildSheet('Jahresabschlussanalyse', [330, 120, 280], [
    /* 1 */ hdr('Bilanz (aufbereitet)', 'Betrag'),
    /* 2 */ ['Anlagevermögen', I('400000')],
    /* 3 */ ['Vorräte', I('120000')],
    /* 4 */ ['kurzfristige Forderungen', I('90000')],
    /* 5 */ ['liquide Mittel', I('30000')],
    /* 6 */ [H('Gesamtkapital (Bilanzsumme)'), S('=SUMME(B2:B5)')],
    /* 7 */ ['Eigenkapital', I('220000')],
    /* 8 */ ['langfristiges Fremdkapital', I('260000')],
    /* 9 */ ['kurzfristiges Fremdkapital', E('=B6-B7-B8')],
    /* 10 */ [],
    /* 11 */ [H('GuV und Cashflow')],
    /* 12 */ ['Umsatzerlöse', I('900000')],
    /* 13 */ ['Jahresüberschuss', I('54000')],
    /* 14 */ ['Fremdkapitalzinsen', I('14000')],
    /* 15 */ ['Abschreibungen', I('40000')],
    /* 16 */ ['Veränderung langfristiger Rückstellungen', I('6000')],
    /* 17 */ [H('Cashflow (vereinfacht)'), S('=B13+B15+B16')],
    /* 18 */ [],
    /* 19 */ hdr('Kennzahl', 'Wert', 'Beurteilung'),
    /* 20 */ ['Eigenkapitalquote', P('=B7/B6'), '=WENN(B20>=30%;"solide";WENN(B20>=8%;"ausreichend";"kritisch (URG: unter 8 %)"))'],
    /* 21 */ ['Verschuldungsgrad', P('=(B8+B9)/B7')],
    /* 22 */ ['Anlagendeckung I (EK / AV)', P('=B7/B2')],
    /* 23 */ ['Anlagendeckung II ((EK + langfr. FK) / AV)', P('=(B7+B8)/B2'), '=WENN(B23>=1;"goldene Bilanzregel erfüllt";"AV teilweise kurzfristig finanziert")'],
    /* 24 */ ['Liquidität 1. Grades', P('=B5/B9')],
    /* 25 */ ['Liquidität 2. Grades', P('=(B5+B4)/B9'), '=WENN(B25>=1;"gut";"angespannt")'],
    /* 26 */ ['Liquidität 3. Grades', P('=(B5+B4+B3)/B9')],
    /* 27 */ ['Eigenkapitalrentabilität', P('=B13/B7')],
    /* 28 */ ['Gesamtkapitalrentabilität', P('=(B13+B14)/B6')],
    /* 29 */ ['Umsatzrentabilität', P('=B13/B12')],
    /* 30 */ ['Kapitalumschlag', ['=B12/B6', 'num']],
    /* 31 */ ['ROI (Umsatzrentabilität × Kapitalumschlag)', P('=B29*B30')],
    /* 32 */ ['fiktive Schuldentilgungsdauer (Jahre)', ['=(B8+B9-B5)/B17', 'num'], '=WENN(B32>15;"kritisch (URG: über 15 Jahre)";"unbedenklich")'],
    /* 33 */ [H('URG-Prüfung'), '', '=WENN(UND(B20<8%;B32>15);"Reorganisationsbedarf wird vermutet";"kein Reorganisationsbedarf")'],
  ])
}

function plankosten(): SheetData {
  return buildSheet('Flexible Plankostenrechnung', [360, 140], [
    ['Plankosten bei Planbeschäftigung', I('100000')],
    ['davon fixe Plankosten', I('40000')],
    ['Planbeschäftigung (Stunden)', I('5000', 'int')],
    ['Istbeschäftigung (Stunden)', I('4000', 'int')],
    ['Istkosten (zu Planpreisen)', I('92000')],
    [],
    ['Plankostenverrechnungssatz', E('=B1/B3')],
    ['variabler Plankostensatz', E('=(B1-B2)/B3')],
    ['Sollkosten bei Istbeschäftigung', E('=B2+B8*B4')],
    ['verrechnete Plankosten', E('=B7*B4')],
    [],
    [H('Verbrauchsabweichung'), S('=B5-B9')],
    [H('Beschäftigungsabweichung'), S('=B9-B10')],
    [H('Gesamtabweichung'), T('=B5-B10')],
    ['Beurteilung', '=WENN(B12>0;"Mehrverbrauch – Ursachen analysieren";"wirtschaftlich gearbeitet")'],
  ])
}

function finanzplan(): SheetData {
  const m = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni']
  const cols = 'BCDEFG'
  const ein = ['40000', '38000', '45000', '42000', '39000', '47000']
  const aus = ['42000', '41000', '39000', '44000', '40000', '43000']
  return buildSheet('Finanzplan / Liquiditätsplanung', [190, 92, 92, 92, 92, 92, 92], [
    hdr('', ...m),
    ['Anfangsbestand', ...[...cols].map((_c, i): Spec => (i === 0 ? I('15000') : E(`=${cols[i - 1]}6`)))],
    ['+ Einzahlungen', ...ein.map((v) => I(v))],
    ['− Auszahlungen', ...aus.map((v) => I(v))],
    ['Über-/Unterdeckung', ...[...cols].map((c) => E(`=${c}3-${c}4`))],
    [H('Endbestand'), ...[...cols].map((c) => S(`=${c}2+${c}5`))],
    ['Kontokorrentrahmen', I('10000')],
    ['Status', ...[...cols].map((c): Spec => `=WENN(${c}6<-$B$7;"Rahmen überschritten!";WENN(${c}6<0;"Kontokorrent";"ok"))`)],
  ])
}

function leer(): SheetData {
  return buildSheet('', [180, 110, 110, 110], [[], [], [], [], [], []])
}

export const SHEET_PRESETS: SheetPreset[] = [
  { id: 'leer', title: 'Leeres Rechenblatt', jahrgang: 1, build: leer },
  { id: 'rechnen', title: 'Wirtschaftliches Rechnen', jahrgang: 1, build: wirtschaftlichesRechnen },
  { id: 'uva', title: 'USt-Zahllast / UVA', jahrgang: 1, build: uva },
  { id: 'ea', title: 'Einnahmen-Ausgaben-Rechnung', jahrgang: 1, build: eaRechnung },
  { id: 'afa', title: 'Abschreibungsplan (AfA)', jahrgang: 1, build: afaPlan },
  { id: 'saldenbilanz', title: 'Summen- und Saldenbilanz', jahrgang: 2, build: saldenbilanz },
  { id: 'kfz', title: 'Pkw – Privatanteil', jahrgang: 2, build: kfz },
  { id: 'wertpapiere', title: 'Wertpapierabrechnung', jahrgang: 2, build: wertpapiere },
  { id: 'gehalt', title: 'Gehaltsabrechnung', jahrgang: 2, build: gehalt },
  { id: 'sonderzahlung', title: 'Sonderzahlung', jahrgang: 2, build: sonderzahlung },
  { id: 'handel', title: 'Handelskalkulation', jahrgang: 3, build: handelskalk },
  { id: 'differenz', title: 'Differenzkalkulation', jahrgang: 3, build: differenzkalk },
  { id: 'kostenarten', title: 'Überleitung Aufwand → Kosten', jahrgang: 3, build: kostenarten },
  { id: 'bab', title: 'Betriebsabrechnungsbogen (BAB)', jahrgang: 3, build: bab },
  { id: 'zuschlag', title: 'Zuschlagskalkulation', jahrgang: 3, build: zuschlagskalk },
  { id: 'aequivalenz', title: 'Divisions-/Äquivalenzziffernkalkulation', jahrgang: 3, build: aequivalenz },
  { id: 'db', title: 'Deckungsbeitragsrechnung', jahrgang: 3, build: dbRechnung },
  { id: 'zusatz', title: 'Zusatzauftrag & Preisuntergrenze', jahrgang: 3, build: zusatzauftrag },
  { id: 'betriebserfolg', title: 'Betriebserfolg', jahrgang: 3, build: betriebserfolg },
  { id: 'abgang', title: 'Ausscheiden einer Anlage', jahrgang: 3, build: anlagenabgang },
  { id: 'vorrat', title: 'Vorratsbewertung', jahrgang: 3, build: vorratsbewertung },
  { id: 'forderungen', title: 'Forderungsbewertung (EWB/PWB)', jahrgang: 4, build: forderungen },
  { id: 'fremdwaehrung', title: 'Fremdwährungsbewertung', jahrgang: 4, build: fremdwaehrung },
  { id: 'abgrenzung', title: 'Rechnungsabgrenzung', jahrgang: 4, build: abgrenzung },
  { id: 'gewinnverteilung', title: 'Gewinnverteilung OG/KG', jahrgang: 4, build: gewinnverteilung },
  { id: 'mwr', title: 'Mehr-Weniger-Rechnung & KöSt', jahrgang: 4, build: mwr },
  { id: 'kennzahlen', title: 'Kennzahlen / Bilanzanalyse', jahrgang: 5, build: kennzahlen },
  { id: 'plankosten', title: 'Plankosten & Abweichungen', jahrgang: 5, build: plankosten },
  { id: 'finanzplan', title: 'Finanzplan', jahrgang: 5, build: finanzplan },
]

export const preset = (id: string) => SHEET_PRESETS.find((p) => p.id === id)!.build()
