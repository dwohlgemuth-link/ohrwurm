import { midiToHz } from './pitch'
import { parseNotation } from './melody'

export type Voice = 'pfeifen' | 'summen' | 'klavier'

export interface RenderOptions {
  voice: Voice
  bpm: number
  transpose?: number
  /** Unsauberkeit: 0 = perfekt, 1 = ziemlich schief */
  wobble?: number
  noise?: number
  maxSeconds?: number
  seed?: number
  sampleRate?: number
}

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const HARMONICS: Record<Voice, number[]> = {
  pfeifen: [1, 0.04],
  summen: [1, 0.55, 0.28, 0.12, 0.05],
  klavier: [1, 0.4, 0.18, 0.08],
}

/** Erzeugt eine Melodie, bei Bedarf absichtlich schief, holprig und verrauscht wie ein echter Mensch. */
export function renderMelody(notation: string, opts: RenderOptions): Float32Array {
  const { voice, bpm, transpose = 0, wobble = 0, noise = 0, maxSeconds = 14, seed = 1, sampleRate = 16000 } = opts
  const rnd = random(seed)
  const partials = HARMONICS[voice]
  const notes = parseNotation(notation).map((n) => ({
    midi: n.midi === null ? null : n.midi + transpose + (rnd() - 0.5) * 0.7 * wobble,
    seconds: ((n.beats * 60) / bpm) * (1 + (rnd() - 0.5) * 0.35 * wobble),
  }))
  const total = Math.min(maxSeconds, notes.reduce((s, n) => s + n.seconds, 0) + 0.4)
  const out = new Float32Array(Math.ceil(total * sampleRate))
  let at = Math.round(0.15 * sampleRate)
  let phase = 0
  let current = notes.find((n) => n.midi !== null)?.midi ?? 60
  for (const n of notes) {
    const len = Math.round(n.seconds * sampleRate)
    if (n.midi !== null) {
      const attack = 0.02 * sampleRate
      const release = Math.min(0.06 * sampleRate, len * 0.3)
      for (let i = 0; i < len && at + i < out.length; i++) {
        const t = i / sampleRate
        current += (n.midi - current) * (voice === 'klavier' ? 1 : 0.004)
        const vibrato = voice === 'klavier' ? 0 : 0.18 * Math.sin(2 * Math.PI * 5.4 * t) * Math.min(1, t * 3)
        phase += midiToHz(current + vibrato) / sampleRate
        const env = Math.min(1, i / attack, (len - i) / release) * (voice === 'klavier' ? Math.exp(-2.2 * t) : 1)
        let s = 0
        for (let h = 0; h < partials.length; h++) s += partials[h] * Math.sin(2 * Math.PI * phase * (h + 1))
        out[at + i] = s * env * 0.28
      }
    }
    at += len
  }
  if (noise > 0) for (let i = 0; i < out.length; i++) out[i] += (rnd() - 0.5) * noise
  return out
}

/** Reines Rauschen mit schwankender Lautstärke, zum Testen der Fehlermeldung. */
export function renderNoise(seconds = 4, sampleRate = 16000): Float32Array {
  const rnd = random(7)
  let low = 0
  return Float32Array.from({ length: seconds * sampleRate }, (_, i) => {
    low = low * 0.7 + (rnd() - 0.5) * 0.3
    return (low + (rnd() - 0.5) * 0.25) * (0.6 + 0.4 * Math.sin((2 * Math.PI * 0.7 * i) / sampleRate))
  })
}
