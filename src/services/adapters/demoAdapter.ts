import type { Candidate } from '../../types'
import type { RecognitionProvider } from '../recognitionService'
import { DEMO_SONGS } from '../../data/demoSongs'
import { matchContour, notationToContour, toQueryContour, type MelodyMatch } from '../../audio/melody'

const catalogue = DEMO_SONGS.map((song) => ({ song, contour: notationToContour(song.notation, song.bpm) }))

const round = (n: number) => Math.round(n * 100) / 100

function describe(match: MelodyMatch): string[] {
  const { transpose, tempoRatio } = match.alignment
  const lines = [`${Math.round(match.hitRatio * 100)} % deiner Töne liegen auf dieser Melodie`]
  const semis = Math.abs(transpose)
  lines.push(semis === 0 ? 'In derselben Tonart wie im Katalog' : `${semis} ${semis === 1 ? 'Halbton' : 'Halbtöne'} ${transpose > 0 ? 'höher' : 'tiefer'} als im Katalog, das zählt nicht als Fehler`)
  if (tempoRatio > 1.15) lines.push(`Etwa ${Math.round((tempoRatio - 1) * 100)} % schneller`)
  else if (tempoRatio < 0.87) lines.push(`Etwa ${Math.round((1 - tempoRatio) * 100)} % langsamer`)
  return lines
}

/** Echter Melodie-Vergleich, aber nur gegen den kleinen eingebauten Katalog. */
export const demoAdapter: RecognitionProvider = {
  id: 'demo',
  label: 'Demo-Katalog',
  description: `${DEMO_SONGS.length} gemeinfreie Melodien, Abgleich direkt in deinem Browser. Keine echte Musikdatenbank.`,
  isDemo: true,
  async recognize({ track }, signal) {
    const query = toQueryContour(track)
    const results: Candidate[] = []
    for (const { song, contour } of catalogue) {
      const match = matchContour(query, contour)
      const { notation, bpm, ...meta } = song
      results.push({
        song: meta,
        melodyScore: match.score,
        evidence: describe(match),
        alignment: { ...match.alignment, query: match.alignment.query.map(round), reference: match.alignment.reference.map(round) },
        notation: `${bpm}|${notation}`,
      })
      await new Promise((r) => setTimeout(r, 0)) // Oberfläche bleibt bedienbar
      signal.throwIfAborted()
    }
    return results
  },
}
