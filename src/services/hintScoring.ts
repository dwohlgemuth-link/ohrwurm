import type { Candidate, HintCheck, HintField, Hints, RankedResult, SongMeta } from '../types'

export const EMPTY_HINTS: Hints = {
  genre: '', artist: '', decade: '', language: '', tempo: '', mood: '', lyrics: '', mode: 'weight', strength: 0.5,
}

export const HINT_FIELDS: HintField[] = ['genre', 'artist', 'decade', 'language', 'tempo', 'mood', 'lyrics']

export const HINT_LABELS: Record<HintField, string> = {
  genre: 'Genre', artist: 'Künstler', decade: 'Zeitraum', language: 'Sprache', tempo: 'Tempo', mood: 'Stimmung', lyrics: 'Text',
}

export const activeHintFields = (h: Hints) => HINT_FIELDS.filter((f) => h[f].trim() !== '')

/** Wertebereich eines Zeitraums, z. B. "1980" = 1980–1989, "1800-1849" = Spanne. */
export function decadeRange(value: string): [number, number] | null {
  const span = /^(\d{4})-(\d{4})$/.exec(value)
  if (span) return [Number(span[1]), Number(span[2])]
  const single = /^\d{4}$/.exec(value)
  return single ? [Number(value), Number(value) + 9] : null
}

const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Ähnlichkeit zweier Wörter über gemeinsame Buchstabenpaare, verzeiht Tippfehler. */
function similarity(a: string, b: string): number {
  if (a === b) return 1
  if (a.length < 3 || b.length < 3) return 0
  const pairs = (s: string) => Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2))
  const rest = pairs(b)
  const total = a.length + b.length - 2
  let hits = 0
  for (const p of pairs(a)) {
    const at = rest.indexOf(p)
    if (at >= 0) {
      hits++
      rest.splice(at, 1)
    }
  }
  return (2 * hits) / total
}

/** Welcher Anteil der gesuchten Wörter kommt (ungefähr) im Text vor? */
function wordOverlap(needle: string, haystack: string): number {
  const wanted = normalize(needle).split(' ').filter(Boolean)
  const words = normalize(haystack).split(' ')
  if (wanted.length === 0) return 0
  return wanted.filter((w) => words.some((x) => similarity(w, x) >= 0.7)).length / wanted.length
}

const verdictFor = (value: number, high = 0.75, low = 0.34): 'match' | 'partial' | 'miss' =>
  value >= high ? 'match' : value >= low ? 'partial' : 'miss'

function checkHint(field: HintField, wanted: string, song: SongMeta): HintCheck {
  const label = HINT_LABELS[field]
  const unknown: HintCheck = { field, verdict: 'unknown', text: `${label}: keine Angabe zum Song` }
  const compare = (actual: string | null, value = actual === null ? 0 : wordOverlap(wanted, actual)): HintCheck => {
    if (actual === null) return unknown
    const verdict = verdictFor(value)
    const text = verdict === 'match' ? `${label} passt: ${actual}` : verdict === 'partial' ? `${label} passt teilweise: ${actual}` : `${label} weicht ab: ${actual}`
    return { field, verdict, text }
  }
  switch (field) {
    case 'decade': {
      const range = decadeRange(wanted)
      if (song.year === null || !range) return unknown
      const distance = Math.max(0, range[0] - song.year, song.year - range[1])
      return compare(String(song.year), distance === 0 ? 1 : distance <= 10 ? 0.5 : 0)
    }
    case 'mood':
      return song.moods.length ? compare(song.moods.join(', '), wordOverlap(wanted, song.moods.join(' '))) : unknown
    case 'lyrics': {
      if (song.lyrics === null) return unknown
      const verdict = verdictFor(wordOverlap(wanted, song.lyrics), 0.7)
      return { field, verdict, text: { match: 'Textfetzen kommt vor', partial: 'Textfetzen kommt teilweise vor', miss: 'Textfetzen nicht gefunden' }[verdict] }
    }
    case 'artist':
      return compare(song.artist)
    default:
      return compare(song[field])
  }
}

const POINTS = { match: 1, partial: 0.5, miss: 0, unknown: null } as const

/**
 * Hinweise verstärken oder dämpfen die Melodie-Wertung, ersetzen sie aber nie:
 * Ohne passende Melodie bringt auch der beste Hinweis keinen Treffer nach oben.
 */
export function rankCandidates(candidates: Candidate[], hints: Hints): RankedResult[] {
  const fields = activeHintFields(hints)
  const byMelody = [...candidates].sort((a, b) => b.melodyScore - a.melodyScore)
  return byMelody
    .map((c, i): RankedResult => {
      const hintChecks = fields.map((f) => checkHint(f, hints[f], c.song))
      const points = hintChecks.map((h) => POINTS[h.verdict]).filter((p) => p !== null)
      const fit = points.length ? points.reduce((s: number, p) => s + p, 0) / points.length : 0.5
      const factor = 1 + hints.strength * (2 * fit - 1) * 0.6
      const score = Math.max(0, Math.min(0.99, c.melodyScore * factor))
      return { ...c, score, hintDelta: score - c.melodyScore, hintChecks, rank: 0, melodyRank: i + 1 }
    })
    .filter((r) => hints.mode === 'weight' || r.hintChecks.every((h) => h.verdict !== 'miss'))
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ ...r, rank: i + 1 }))
}
