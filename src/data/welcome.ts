import type { Note } from '../types'
import { aufgabe, blatt, breakeven, buchung, definition, formel, h2, loesung, merke, p, tkonto, ul } from './lehrplan'

export function welcomeNote(): Omit<Note, 'folderId' | 'createdAt' | 'updatedAt'> {
  return {
    id: 'willkommen',
    title: 'Willkommen bei U+Controll',
    tags: ['Beispiel'],
    favorite: false,
    deletedAt: null,
    content: {
      type: 'doc',
      content: [
        p('U+Controll ist dein Heft für Unternehmensrechnung und Controlling. Alles wird sofort auf diesem Gerät gespeichert – mit einem Konto auch in der Cloud.'),
        h2('Buchungssätze'),
        p('Soll links, Haben rechts. Kontonummern werden aus dem Kontenrahmen vorgeschlagen, „+ Steuer“ ergänzt Vor- bzw. Umsatzsteuer, und U+Controll prüft, ob Soll und Haben gleich sind.'),
        buchung([['S', '5000 Handelswareneinsatz 20%', 1000], ['S', '2500 Vorsteuer (VSt)', 200], ['H', '3300 Lieferverbindlichkeiten', 1200]], 'Wareneinkauf auf Ziel', 'ER 1'),
        h2('Rechenblätter mit Excel-Formeln'),
        p('Gelbe Felder sind Eingaben – alles andere rechnet sich wie in Excel neu. Formeln mit =, z. B. =SUMME(B2:B5) oder =WENN(B4>6;0,5;1).'),
        blatt('afa'),
        h2('Kästen'),
        definition('Imparitätsprinzip', 'Nicht realisierte Verluste müssen ausgewiesen werden, nicht realisierte Gewinne dürfen nicht ausgewiesen werden.'),
        merke('Unter „Kasten“ in der Werkzeugleiste gibt es Merke, Definition, Beispiel, Achtung, Aufgabe, Lösung und Textfeld.'),
        aufgabe('Wie hoch ist die Zahllast bei 4.000 € USt und 2.600 € VSt?'),
        loesung(['Zahllast = 4.000 − 2.600 = 1.400 €']),
        h2('T-Konten'),
        tkonto('2700 Kassa', [['AB', 800], ['Barverkauf', 360]], [['Büromaterial', 120], ['Porto', 40]]),
        h2('Formeln und Break-even'),
        formel('x_{BEP} = \\frac{K_f}{p - k_v}'),
        breakeven(12000, 50, 30),
        h2('Und sonst'),
        ul('Strg + K öffnet die Suche.', 'Unter „Lehrplan & Vorlagen“ legst du für jedes Thema des HAK-Lehrplans eine fertige Notiz an.', 'Die Formelsammlung fügt Kennzahlen mit einem Klick ein.'),
      ],
    },
  }
}
