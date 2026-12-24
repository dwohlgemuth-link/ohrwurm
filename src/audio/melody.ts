import type { Alignment, NoteEvent, PitchTrack } from '../types'

/** Zeitraster für den Abgleich */
export const MATCH_HOP = 0.1
const SHIFT_RANGE = 9
const TEMPO_FACTORS = [0.72, 1.35]
const DEAD_ZONE = 0.35 // Halbtöne, die als "getroffen" gelten
const MAX_COST = 3

/** Fasst den Tonhöhenverlauf zu Noten zusammen. */
export function segmentNotes(track: PitchTrack): NoteEvent[] {
  const notes: NoteEvent[] = []
  let sum = 0
  let count = 0
  let start = 0
  const flush = (end: number) => {
    const duration = (end - start) * track.hop
    if (count > 0 && duration >= 0.07) notes.push({ midi: sum / count, start: start * track.hop, duration })
    sum = 0
    count = 0
  }
  track.midi.forEach((m, i) => {
    if (m === null) {
      flush(i)
      return
    }
    if (count > 0 && Math.abs(m - sum / count) > 0.65) flush(i)
    if (count === 0) start = i
    sum += m
    count++
  })
  flush(track.midi.length)
  return notes
}

/** Stimmhafte Anteile im Abgleichraster, Pausen entfernt, Verstimmung herausgerechnet. */
export function toQueryContour(track: PitchTrack): number[] {
  const step = Math.max(1, Math.round(MATCH_HOP / track.hop))
  const out: number[] = []
  for (let i = 0; i < track.midi.length; i += step) {
    const chunk = track.midi.slice(i, i + step).filter((m): m is number => m !== null)
    if (chunk.length * 2 < step) continue
    chunk.sort((a, b) => a - b)
    out.push(chunk[chunk.length >> 1])
  }
  // Mittlere Abweichung vom Halbtonraster (Kreismittel), z. B. alles 30 Cent zu tief
  let x = 0
  let y = 0
  for (const m of out) {
    x += Math.cos(2 * Math.PI * m)
    y += Math.sin(2 * Math.PI * m)
  }
  const detune = Math.atan2(y, x) / (2 * Math.PI)
  return out.map((m) => m - detune)
}

const NOTE_OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "C4 D#4/.5 r/1" zu Noten (Dauer in Schlägen). B ist international, also das deutsche H. */
export function parseNotation(notation: string): { midi: number | null; beats: number }[] {
  return notation
    .trim()
    .split(/\s+/)
    .map((token) => {
      const m = /^(?:([A-G])([#b]?)(\d)|r)(?:\/([\d.]+))?$/.exec(token)
      if (!m) throw new Error(`Ungültige Note: ${token}`)
      const beats = m[4] ? Number(m[4]) : 1
      if (!m[1]) return { midi: null, beats }
      const accidental = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
      return { midi: 12 * (Number(m[3]) + 1) + NOTE_OFFSETS[m[1]] + accidental, beats }
    })
}

export function notationToContour(notation: string, bpm: number, hop = MATCH_HOP): number[] {
  const out: number[] = []
  let time = 0
  for (const n of parseNotation(notation)) {
    if (n.midi === null) continue
    time += (n.beats * 60) / bpm
    while (out.length * hop < time - hop / 2) out.push(n.midi)
  }
  return out
}

const median = (v: ArrayLike<number>) => {
  const s = Float32Array.from(v).sort()
  return s[s.length >> 1] ?? 0
}

const frameCost = (a: number, b: number) => {
  const d = Math.abs(a - b)
  const folded = Math.min(d, Math.abs(d - 12) + 1.2) // Oktavfehler der Tonhöhenerkennung mildern
  return folded < DEAD_ZONE ? 0 : Math.min(folded - DEAD_ZONE, MAX_COST)
}

/**
 * Subsequenz-DTW: Die Eingabe darf irgendwo in der Referenz beginnen und enden.
 * Schrittweiten (1,1), (1,2), (2,1) begrenzen die Tempoabweichung auf das 0,5- bis 2-Fache.
 */
function subsequenceDtw(q: Float32Array, r: Float32Array, shift: number, table: Float32Array) {
  const n = q.length
  const m = r.length
  const cost = (i: number, j: number) => frameCost(q[i] + shift, r[j])
  for (let j = 0; j < m; j++) table[j] = cost(0, j)
  for (let i = 1; i < n; i++) {
    const row = i * m
    table[row] = Infinity
    for (let j = 1; j < m; j++) {
      const c = cost(i, j)
      let best = table[row - m + j - 1]
      if (j > 1) best = Math.min(best, table[row - m + j - 2])
      if (i > 1) best = Math.min(best, table[row - 2 * m + j - 1] + cost(i - 1, j))
      table[row + j] = best + c
    }
  }
  let end = 0
  let min = Infinity
  for (let j = 0; j < m; j++) {
    const v = table[(n - 1) * m + j]
    if (v < min) {
      min = v
      end = j
    }
  }
  return { cost: min / n, end }
}

function tracePath(q: Float32Array, r: Float32Array, shift: number, table: Float32Array, end: number) {
  const m = r.length
  const refIndex = new Array<number>(q.length).fill(0)
  let i = q.length - 1
  let j = end
  refIndex[i] = j
  while (i > 0 && j > 0) {
    const diag = table[(i - 1) * m + j - 1]
    const skip = j > 1 ? table[(i - 1) * m + j - 2] : Infinity
    const slow = i > 1 ? table[(i - 2) * m + j - 1] + frameCost(q[i - 1] + shift, r[j]) : Infinity
    if (slow < diag && slow < skip) {
      refIndex[i - 1] = j
      i -= 2
      j -= 1
    } else {
      j -= skip < diag ? 2 : 1
      i -= 1
    }
    refIndex[i] = j
  }
  return refIndex
}

export interface MelodyMatch {
  /** mittlere Abweichung in Halbtönen jenseits der Toleranz */
  cost: number
  score: number
  alignment: Alignment
  /** Anteil der Zeitpunkte, die innerhalb der Toleranz liegen */
  hitRatio: number
}

/** Kosten zu 0..1. Empirisch auf den Demo-Katalog abgestimmt, siehe tests/recognition.test.ts */
export const costToScore = (cost: number) => 0.98 * Math.exp(-((cost / 0.5) ** 1.6))

let scratch = new Float32Array(0)

/** Vergleicht unabhängig von Tonart und (in Grenzen) vom Tempo. */
export function matchContour(query: number[], reference: number[]): MelodyMatch {
  const q = Float32Array.from(query)
  const qMedian = median(q)
  let best = { cost: Infinity, end: 0, shift: 0, tempo: 1, ref: new Float32Array(0) }
  for (const tempo of TEMPO_FACTORS) {
    // Referenz zweimal hintereinander: viele wiederholen eine Melodie einfach
    const once = Math.max(2, Math.round(reference.length * tempo))
    const ref = new Float32Array(once * 2)
    for (let i = 0; i < ref.length; i++) ref[i] = reference[Math.min(reference.length - 1, Math.floor((i % once) / tempo))]
    if (scratch.length < q.length * ref.length) scratch = new Float32Array(q.length * ref.length)
    const base = Math.round(median(ref) - qMedian)
    for (let s = -SHIFT_RANGE; s <= SHIFT_RANGE; s++) {
      const r = subsequenceDtw(q, ref, base + s, scratch)
      if (r.cost < best.cost) best = { ...r, shift: base + s, tempo, ref }
    }
  }
  if (!Number.isFinite(best.cost)) {
    return { cost: MAX_COST, score: 0, hitRatio: 0, alignment: { query, reference: query, transpose: 0, tempoRatio: 1 } }
  }
  subsequenceDtw(q, best.ref, best.shift, scratch)
  const path = tracePath(q, best.ref, best.shift, scratch, best.end)
  const aligned = path.map((j) => best.ref[j] - best.shift)
  const hits = query.filter((m, i) => frameCost(m, aligned[i]) === 0).length
  const refSpan = Math.max(1, path[path.length - 1] - path[0]) / best.tempo
  return {
    cost: best.cost,
    score: costToScore(best.cost),
    hitRatio: hits / query.length,
    alignment: { query, reference: aligned, transpose: -best.shift, tempoRatio: refSpan / q.length },
  }
}
