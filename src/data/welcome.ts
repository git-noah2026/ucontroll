import type { Note } from '../types'
import { breakeven, buchung, formel, h2, merke, p, tkonto, ul } from './lehrplan'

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
        p('Über „Buchung“ in der Werkzeugleiste fügst du einen Buchungssatz ein. Kontonummern werden aus dem Einheitskontenrahmen vorgeschlagen, und U+Controll prüft, ob Soll und Haben gleich sind.'),
        buchung([['S', '5010 Wareneinkauf', 1000], ['S', '2500 Vorsteuer', 200], ['H', '3300 Lieferverbindlichkeiten', 1200]]),
        h2('T-Konten'),
        p('Summen und Saldo rechnet das T-Konto selbst aus.'),
        tkonto('2700 Kassa', [['AB', 800], ['Barverkauf', 360]], [['Büromaterial', 120], ['Porto', 40]]),
        h2('Formeln'),
        formel('x_{BEP} = \\frac{K_f}{p - k_v}'),
        merke('Merke: Die Formelsammlung links enthält Kennzahlen aus allen fünf Jahrgängen. Ein Klick fügt sie in die offene Notiz ein.'),
        h2('Break-even-Diagramm'),
        breakeven(12000, 50, 30),
        h2('Und sonst'),
        ul('Strg + K öffnet die Suche.', 'Unter „Lehrplan & Vorlagen“ legst du Notizen mit fertiger Gliederung an.', 'Tabellen eignen sich für Kalkulationsschemata und den BAB.'),
      ],
    },
  }
}
