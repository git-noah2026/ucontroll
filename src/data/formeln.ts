export interface Formel {
  id: string
  jahrgang: 1 | 2 | 3 | 4 | 5
  title: string
  latex: string
  desc: string
}

/** Formeln und Kennzahlen für Unternehmensrechnung & Controlling (HAK). */
export const FORMELN: Formel[] = [
  // 1. Jahrgang
  { id: 'bilanzgleichung', jahrgang: 1, title: 'Bilanzgleichung', latex: '\\text{Aktiva} = \\text{Passiva} = \\text{EK} + \\text{FK}', desc: 'Vermögen = Eigenkapital + Fremdkapital.' },
  { id: 'brutto', jahrgang: 1, title: 'Brutto aus Netto', latex: '\\text{Brutto} = \\text{Netto} \\cdot \\left(1 + \\tfrac{\\text{USt-Satz}}{100}\\right)', desc: 'Normalsteuersatz in Österreich: 20 %.' },
  { id: 'netto', jahrgang: 1, title: 'Netto aus Brutto', latex: '\\text{Netto} = \\frac{\\text{Brutto}}{1{,}2}', desc: 'Bei 20 % USt; bei 10 % durch 1,1 dividieren.' },
  { id: 'zahllast', jahrgang: 1, title: 'USt-Zahllast', latex: '\\text{Zahllast} = \\text{USt} - \\text{VSt}', desc: 'Negativ = Vorsteuer-Guthaben beim Finanzamt.' },
  { id: 'einstandspreis', jahrgang: 1, title: 'Einstandspreis', latex: '\\text{EP} = \\text{LP} - \\text{Rabatt} - \\text{Skonto} + \\text{Bezugskosten}', desc: 'Listenpreis → Zielpreis → Kassapreis → Einstandspreis.' },
  { id: 'erfolg', jahrgang: 1, title: 'Gewinn (GuV)', latex: '\\text{Gewinn} = \\text{Erträge} - \\text{Aufwendungen}', desc: 'Saldo des GuV-Kontos.' },
  { id: 'ek-vergleich', jahrgang: 1, title: 'Gewinn durch EK-Vergleich', latex: 'G = \\text{EK}_{\\text{Ende}} - \\text{EK}_{\\text{Anf}} + \\text{PE} - \\text{PEinl}', desc: 'PE = Privatentnahmen, PEinl = Privateinlagen.' },
  { id: 'ea', jahrgang: 1, title: 'E/A-Rechnung', latex: '\\text{Gewinn} = \\text{Betriebseinnahmen} - \\text{Betriebsausgaben}', desc: 'Zufluss-Abfluss-Prinzip (Ausnahme: Anlagen über AfA).' },

  // 2. Jahrgang
  { id: 'afa-linear', jahrgang: 2, title: 'Lineare AfA', latex: '\\text{AfA} = \\frac{\\text{AK}}{\\text{ND}}', desc: 'Anschaffungskosten durch Nutzungsdauer in Jahren.' },
  { id: 'halbjahr', jahrgang: 2, title: 'Halbjahres-AfA', latex: '\\text{AfA}_{1} = \\frac{\\text{AK}}{2\\,\\text{ND}}', desc: 'Inbetriebnahme im 2. Halbjahr: halbe Jahres-AfA.' },
  { id: 'buchwert', jahrgang: 2, title: 'Buchwert', latex: '\\text{BW} = \\text{AK} - \\sum \\text{AfA}', desc: 'Restbuchwert nach den bisherigen Abschreibungen.' },
  { id: 'gwg', jahrgang: 2, title: 'Geringwertige WG', latex: '\\text{AK} \\le 1\\,000\\ \\text{€} \\Rightarrow \\text{Sofort-AfA}', desc: 'Wahlrecht; Grenze laut aktueller Rechtslage prüfen.' },
  { id: 'nettolohn', jahrgang: 2, title: 'Nettobezug', latex: '\\text{Netto} = \\text{Brutto} - \\text{SV}_{\\text{DN}} - \\text{LSt}', desc: 'LSt-Bemessung = Brutto − SV-DN (− Freibeträge).' },
  { id: 'lohnnebenkosten', jahrgang: 2, title: 'Personalaufwand', latex: '\\text{PA} = \\text{Brutto} + \\text{SV}_{\\text{DG}} + \\text{DB} + \\text{DZ} + \\text{KommSt}', desc: 'Gesamtkosten des Dienstgebers.' },
  { id: 'pwb', jahrgang: 2, title: 'Pauschalwertberichtigung', latex: '\\text{PWB} = \\frac{\\text{Forderungen}}{1{,}2} \\cdot p\\,\\%', desc: 'Auf den Nettobetrag der nicht einzelbewerteten Forderungen.' },
  { id: 'rechnungsabgrenzung', jahrgang: 2, title: 'Aktive Rechnungsabgrenzung', latex: '\\text{ARA} = \\text{Betrag} \\cdot \\frac{\\text{Monate im Folgejahr}}{\\text{Monate gesamt}}', desc: 'Ausgabe jetzt, Aufwand im nächsten Jahr.' },

  // 3. Jahrgang
  { id: 'db-stueck', jahrgang: 3, title: 'Deckungsbeitrag je Stück', latex: 'db = p - k_v', desc: 'Preis minus variable Stückkosten.' },
  { id: 'db-gesamt', jahrgang: 3, title: 'Betriebserfolg (Teilkosten)', latex: 'BE = db \\cdot x - K_f', desc: 'Gesamt-DB minus Fixkosten.' },
  { id: 'bep', jahrgang: 3, title: 'Break-even-Menge', latex: 'x_{BEP} = \\frac{K_f}{p - k_v}', desc: 'Ab dieser Menge wird Gewinn erzielt.' },
  { id: 'bep-umsatz', jahrgang: 3, title: 'Break-even-Umsatz', latex: 'U_{BEP} = \\frac{K_f}{\\text{DB-Faktor}}, \\quad \\text{DB-Faktor} = \\frac{db}{p}', desc: 'Kritischer Umsatz.' },
  { id: 'sicherheit', jahrgang: 3, title: 'Sicherheitskoeffizient', latex: 'SK = \\frac{U_{Ist} - U_{BEP}}{U_{Ist}} \\cdot 100', desc: 'Um wie viel % der Umsatz sinken darf.' },
  { id: 'pug', jahrgang: 3, title: 'Preisuntergrenze', latex: 'PUG_{kurz} = k_v, \\qquad PUG_{lang} = k', desc: 'Kurzfristig variable, langfristig volle Stückkosten.' },
  { id: 'divkalk', jahrgang: 3, title: 'Divisionskalkulation', latex: 'k = \\frac{K}{x}', desc: 'Gesamtkosten durch Menge (Einproduktbetrieb).' },
  { id: 'herstellkosten', jahrgang: 3, title: 'Herstellkosten', latex: 'HK = FM + MGK + FL + FGK + SEKF', desc: 'Zuschlagskalkulation: Material- + Fertigungskosten.' },
  { id: 'selbstkosten', jahrgang: 3, title: 'Selbstkosten', latex: 'SK = HK + VwGK + VtGK + SEKV', desc: 'Herstellkosten plus Verwaltungs- und Vertriebsgemeinkosten.' },
  { id: 'gk-zuschlag', jahrgang: 3, title: 'Gemeinkostenzuschlag', latex: 'z = \\frac{\\text{Gemeinkosten}}{\\text{Zuschlagsbasis}} \\cdot 100', desc: 'Aus dem BAB, z. B. MGK auf Fertigungsmaterial.' },
  { id: 'handelsspanne', jahrgang: 3, title: 'Handelsspanne', latex: 'HS = \\frac{VP - EP}{VP} \\cdot 100', desc: 'Rohgewinn in % vom Verkaufspreis (netto).' },
  { id: 'rohaufschlag', jahrgang: 3, title: 'Rohaufschlag', latex: 'RA = \\frac{VP - EP}{EP} \\cdot 100', desc: 'Rohgewinn in % vom Einstandspreis.' },
  { id: 'kalkfaktor', jahrgang: 3, title: 'Kalkulationsfaktor', latex: 'KF = \\frac{VP}{EP}', desc: 'Einstandspreis · KF = Verkaufspreis.' },

  // 4. Jahrgang
  { id: 'ekr', jahrgang: 4, title: 'Eigenkapitalrentabilität', latex: 'EKR = \\frac{\\text{Gewinn}}{\\varnothing\\,EK} \\cdot 100', desc: 'Verzinsung des eingesetzten Eigenkapitals.' },
  { id: 'gkr', jahrgang: 4, title: 'Gesamtkapitalrentabilität', latex: 'GKR = \\frac{\\text{Gewinn} + \\text{FK-Zinsen}}{\\varnothing\\,GK} \\cdot 100', desc: 'Verzinsung des gesamten Kapitals.' },
  { id: 'umsatzrent', jahrgang: 4, title: 'Umsatzrentabilität', latex: 'UR = \\frac{\\text{Gewinn}}{\\text{Umsatz}} \\cdot 100', desc: 'Gewinn pro 100 € Umsatz.' },
  { id: 'roi', jahrgang: 4, title: 'Return on Investment', latex: 'ROI = UR \\cdot KU = \\frac{G}{U} \\cdot \\frac{U}{GK}', desc: 'Du-Pont-Schema: Umsatzrentabilität · Kapitalumschlag.' },
  { id: 'ekq', jahrgang: 4, title: 'Eigenkapitalquote', latex: 'EKQ = \\frac{EK}{GK} \\cdot 100', desc: 'URG-Grenze: unter 8 % Reorganisationsbedarf (mit fiktiver SchTD > 15 J.).' },
  { id: 'verschuldung', jahrgang: 4, title: 'Verschuldungsgrad', latex: 'VG = \\frac{FK}{EK} \\cdot 100', desc: 'Fremdkapital im Verhältnis zum Eigenkapital.' },
  { id: 'liq2', jahrgang: 4, title: 'Liquidität 2. Grades', latex: 'L_2 = \\frac{\\text{Zahlungsmittel} + \\text{kurzfr. Forderungen}}{\\text{kurzfr. FK}} \\cdot 100', desc: 'Quick Ratio; Ziel: mindestens 100 %.' },
  { id: 'anlagendeckung', jahrgang: 4, title: 'Anlagendeckung', latex: 'AD = \\frac{EK + \\text{langfr. FK}}{AV} \\cdot 100', desc: 'Goldene Bilanzregel: AV langfristig finanziert.' },
  { id: 'cashflow', jahrgang: 4, title: 'Cashflow (vereinfacht)', latex: 'CF = \\text{Gewinn} + \\text{AfA} + \\Delta\\,\\text{langfr. RSt}', desc: 'Indirekte Ermittlung aus dem Jahresabschluss.' },
  { id: 'schtd', jahrgang: 4, title: 'Fiktive Schuldentilgungsdauer', latex: 'SchTD = \\frac{FK - \\text{liquide Mittel}}{\\text{Cashflow}}', desc: 'In Jahren; URG-Grenze 15 Jahre.' },
  { id: 'verbrauchsabw', jahrgang: 4, title: 'Verbrauchsabweichung', latex: '\\Delta V = K_{Ist} - K_{Soll}', desc: 'Flexible Plankostenrechnung; Sollkosten bei Istbeschäftigung.' },
  { id: 'beschabw', jahrgang: 4, title: 'Beschäftigungsabweichung', latex: '\\Delta B = K_{Soll} - K_{verr}', desc: 'Sollkosten minus verrechnete Plankosten.' },

  // 5. Jahrgang
  { id: 'kapitalwert', jahrgang: 5, title: 'Kapitalwert', latex: 'C_0 = -I_0 + \\sum_{t=1}^{n} \\frac{CF_t}{(1+i)^t}', desc: 'C₀ > 0: Investition ist vorteilhaft.' },
  { id: 'amortisation', jahrgang: 5, title: 'Amortisationsdauer (statisch)', latex: 't_A = \\frac{I_0}{\\varnothing\\,CF}', desc: 'Wann ist das eingesetzte Kapital zurückgeflossen?' },
  { id: 'statrent', jahrgang: 5, title: 'Rentabilität (statisch)', latex: 'R = \\frac{\\varnothing\\,\\text{Gewinn}}{\\varnothing\\,\\text{Kapitaleinsatz}} \\cdot 100, \\quad \\varnothing KE = \\frac{I_0}{2}', desc: 'Durchschnittlich gebundenes Kapital bei linearer AfA.' },
  { id: 'koest', jahrgang: 5, title: 'Körperschaftsteuer', latex: '\\text{KöSt} = 23\\,\\% \\cdot \\text{steuerpfl. Gewinn}', desc: 'Satz seit 2024; Mindest-KöSt beachten.' },
  { id: 'kest', jahrgang: 5, title: 'KESt auf Ausschüttung', latex: '\\text{KESt} = 27{,}5\\,\\% \\cdot \\text{Gewinnausschüttung}', desc: 'Wird von der Gesellschaft einbehalten und abgeführt.' },
]
