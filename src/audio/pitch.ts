import type { PitchTrack } from '../types'

const MIN_HZ = 70
const MAX_HZ = 3000 // Pfeifen liegt oft bei 800–2500 Hz
const YIN_THRESHOLD = 0.18
const FRAME = 1024

export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440)
export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function rms(buf: Float32Array, from = 0, to = buf.length): number {
  let sum = 0
  for (let i = from; i < to; i++) sum += buf[i] * buf[i]
  return Math.sqrt(sum / Math.max(1, to - from))
}

/**
 * YIN (de Cheveigné & Kawahara 2002): Differenzfunktion, kumulativ normiert,
 * erstes Minimum unter der Schwelle, parabolisch interpoliert.
 * Erwartet ca. 16 kHz. Gibt die Grundfrequenz in Hz oder null zurück.
 */
export function yin(buf: Float32Array, offset: number, size: number, sampleRate: number): number | null {
  const maxLag = Math.min(Math.floor(sampleRate / MIN_HZ), size >> 1)
  const minLag = Math.max(2, Math.floor(sampleRate / MAX_HZ))
  const window = size - maxLag
  const d = new Float32Array(maxLag + 1)
  let running = 0
  d[0] = 1
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0
    for (let i = offset, end = offset + window; i < end; i++) {
      const diff = buf[i] - buf[i + lag]
      sum += diff * diff
    }
    running += sum
    d[lag] = running > 0 ? (sum * lag) / running : 1
  }
  for (let lag = minLag; lag < maxLag; lag++) {
    if (d[lag] >= YIN_THRESHOLD) continue
    while (lag + 1 < maxLag && d[lag + 1] < d[lag]) lag++
    const a = d[lag - 1]
    const b = d[lag]
    const c = d[lag + 1]
    const denom = a - 2 * b + c
    const shift = denom !== 0 ? (a - c) / (2 * denom) : 0
    return sampleRate / (lag + Math.max(-1, Math.min(1, shift)))
  }
  return null
}

/** Wirft Ausreißer (Oktavsprünge, Einzelbilder) mit einem Median über 5 Werte heraus. */
export function smoothTrack(midi: (number | null)[]): (number | null)[] {
  return midi.map((value, i) => {
    if (value === null) return null
    const near: number[] = []
    for (let k = Math.max(0, i - 2); k <= Math.min(midi.length - 1, i + 2); k++) {
      const m = midi[k]
      if (m !== null) near.push(m)
    }
    if (near.length < 3) return null
    near.sort((x, y) => x - y)
    return near[near.length >> 1]
  })
}

/** Tonhöhenverlauf eines ganzen Clips. Gibt regelmäßig an die Oberfläche ab, damit nichts ruckelt. */
export async function trackPitch(
  samples: Float32Array,
  sampleRate: number,
  opts: { hop?: number; signal?: AbortSignal } = {},
): Promise<PitchTrack> {
  const hopSamples = Math.round((opts.hop ?? 0.02) * sampleRate)
  const peakRms = loudness(samples, sampleRate)
  const gate = Math.max(0.003, peakRms * 0.08)
  const out: (number | null)[] = []
  let sliceStart = performance.now()
  for (let pos = 0; pos + FRAME <= samples.length; pos += hopSamples) {
    if (rms(samples, pos, pos + FRAME) < gate) {
      out.push(null)
    } else {
      const hz = yin(samples, pos, FRAME, sampleRate)
      out.push(hz === null ? null : hzToMidi(hz))
    }
    if (performance.now() - sliceStart > 14) {
      await new Promise((r) => setTimeout(r, 0))
      opts.signal?.throwIfAborted()
      sliceStart = performance.now()
    }
  }
  return { hop: hopSamples / sampleRate, midi: smoothTrack(out) }
}

/** Lautheit der lauteren Passagen (90. Perzentil über 50-ms-Blöcke). */
export function loudness(samples: Float32Array, sampleRate: number): number {
  const block = Math.max(1, Math.round(sampleRate * 0.05))
  const levels: number[] = []
  for (let i = 0; i < samples.length; i += block) levels.push(rms(samples, i, Math.min(samples.length, i + block)))
  levels.sort((a, b) => a - b)
  return levels[Math.floor(levels.length * 0.9)] ?? 0
}
