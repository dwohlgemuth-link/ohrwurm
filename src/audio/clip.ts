import type { AudioClip, PitchTrack } from '../types'
import { AppError } from '../errors'
import { loudness } from './pitch'
import { segmentNotes } from './melody'

export const ANALYSIS_RATE = 16000
export const MAX_RECORD_SECONDS = 15
export const MAX_TRIM_SECONDS = 15
export const MIN_SECONDS = 2
export const MAX_UPLOAD_MB = 25 // mehr sprengt beim Dekodieren den Speicher von Handys
/** Von langen Dateien wird nur der Anfang geladen, sonst dauert die Analyse zu lange. */
export const MAX_UPLOAD_SECONDS = 180

export async function decodeToMono(data: ArrayBuffer, ctx: BaseAudioContext): Promise<Float32Array> {
  let decoded: AudioBuffer
  try {
    decoded = await ctx.decodeAudioData(data)
  } catch {
    throw new AppError('decode_failed')
  }
  const seconds = Math.min(decoded.duration, MAX_UPLOAD_SECONDS)
  if (seconds < 0.1) throw new AppError('too_short')
  let offline: OfflineAudioContext
  try {
    offline = new OfflineAudioContext(1, Math.ceil(seconds * ANALYSIS_RATE), ANALYSIS_RATE)
  } catch {
    return resample(decoded, seconds) // ältere Safari-Versionen lehnen 16 kHz ab
  }
  const node = offline.createBufferSource()
  node.buffer = decoded
  node.connect(offline.destination) // mischt automatisch auf Mono und rechnet die Abtastrate um
  node.start()
  return (await offline.startRendering()).getChannelData(0)
}

/** Mono-Mischung und Umrechnung von Hand, mit Mittelung gegen Aliasing */
export function resample(buffer: Pick<AudioBuffer, 'numberOfChannels' | 'sampleRate' | 'getChannelData'>, seconds: number): Float32Array {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c))
  const ratio = buffer.sampleRate / ANALYSIS_RATE
  return Float32Array.from({ length: Math.floor(seconds * ANALYSIS_RATE) }, (_, i) => {
    const from = Math.floor(i * ratio)
    const to = Math.max(from + 1, Math.floor((i + 1) * ratio))
    let sum = 0
    for (const ch of channels) for (let k = from; k < to; k++) sum += ch[k] ?? 0
    return sum / ((to - from) * channels.length)
  })
}

export function trimClip(clip: AudioClip, start: number, end: number): AudioClip {
  const from = Math.max(0, Math.floor(start * clip.sampleRate))
  const to = Math.min(clip.samples.length, Math.ceil(end * clip.sampleRate))
  return { ...clip, samples: clip.samples.slice(from, to) }
}

/** Sucht das Fenster mit den meisten klaren Tönen und der meisten Bewegung. */
export function findHighlight(track: PitchTrack, duration: number, windowSeconds = 12): { start: number; end: number } {
  const { midi, hop } = track
  const size = Math.min(midi.length, Math.round(windowSeconds / hop))
  const value = midi.map((m, i) => {
    if (m === null) return 0
    const prev = midi[Math.max(0, i - Math.round(0.1 / hop))]
    const moved = prev !== null && Math.abs(m - prev) > 0.7 && Math.abs(m - prev) < 13
    return 1 + (moved ? 1.5 : 0)
  })
  let sum = 0
  for (let i = 0; i < size; i++) sum += value[i]
  let best = sum
  let at = 0
  for (let i = size; i < value.length; i++) {
    sum += value[i] - value[i - size]
    if (sum > best + 1e-6) {
      best = sum
      at = i - size + 1
    }
  }
  // Stille am Rand abschneiden
  let from = at
  let to = Math.min(midi.length, at + size)
  while (from < to && midi[from] === null) from++
  while (to > from && midi[to - 1] === null) to--
  if ((to - from) * hop < MIN_SECONDS) return { start: 0, end: Math.min(duration, windowSeconds) }
  return { start: Math.max(0, from * hop - 0.1), end: Math.min(duration, to * hop + 0.15) }
}

/** Prüft, ob der Ausschnitt überhaupt eine Melodie enthält, und wirft sonst einen erklärbaren Fehler. */
export function assertUsable(clip: AudioClip, track: PitchTrack) {
  const duration = clip.samples.length / clip.sampleRate
  if (duration < MIN_SECONDS) throw new AppError('too_short')
  if (loudness(clip.samples, clip.sampleRate) < 0.004) throw new AppError('too_quiet')
  const voiced = track.midi.filter((m) => m !== null).length
  if (voiced / Math.max(1, track.midi.length) < 0.25) throw new AppError('noisy')
  const notes = segmentNotes(track)
  const pitches = new Set(notes.map((n) => Math.round(n.midi)))
  if (notes.length < 4 || pitches.size < 3 || voiced * track.hop < 1.5) throw new AppError('no_melody')
}

export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true))
  return new Blob([view.buffer], { type: 'audio/wav' })
}
