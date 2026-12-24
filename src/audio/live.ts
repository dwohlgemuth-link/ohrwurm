import { hzToMidi, rms, yin } from './pitch'
import { getAudioContext } from './context'

export interface LiveState {
  /** Tonhöhe alle LIVE_STEP Sekunden */
  points: (number | null)[]
  level: number
  wave: Float32Array
}

export const LIVE_STEP = 0.04
export const emptyLive = (): LiveState => ({ points: [], level: 0, wave: new Float32Array(0) })

/** Misst Pegel, Wellenform und Tonhöhe eines laufenden Signals. Schreibt in `state`, ohne React zu wecken. */
export function startMonitor(state: LiveState) {
  const ctx = getAudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 4096
  // Safari rechnet nur Knoten, die am Ausgang hängen. Deshalb stumm anschließen.
  const mute = ctx.createGain()
  mute.gain.value = 0
  analyser.connect(mute).connect(ctx.destination)
  const raw = new Float32Array(analyser.fftSize)
  const step = Math.max(1, Math.round(ctx.sampleRate / 16000))
  const reduced = new Float32Array(Math.floor(raw.length / step))
  const startedAt = performance.now()

  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(raw)
    for (let i = 0; i < reduced.length; i++) {
      let sum = 0
      for (let k = 0; k < step; k++) sum += raw[i * step + k]
      reduced[i] = sum / step
    }
    const now = rms(reduced)
    state.level = Math.max(now, state.level * 0.8)
    state.wave = reduced
    const hz = now > 0.004 ? yin(reduced, reduced.length - 1024, 1024, ctx.sampleRate / step) : null
    const previous = state.points.findLast((p) => p !== null)
    let midi = hz === null ? null : hzToMidi(hz)
    // Einzelne Oktavsprünge in der Live-Anzeige glätten
    if (midi !== null && previous != null && Math.abs(Math.abs(midi - previous) - 12) < 0.6) midi += midi > previous ? -12 : 12
    // Nach gedrosselten Timern aufholen, damit die Zeitachse stimmt
    const due = Math.floor((performance.now() - startedAt) / 1000 / LIVE_STEP)
    do state.points.push(midi)
    while (state.points.length < due)
  }, LIVE_STEP * 1000)

  return {
    node: analyser,
    stop() {
      clearInterval(timer)
      analyser.disconnect()
      mute.disconnect()
      state.level = 0
    },
  }
}
