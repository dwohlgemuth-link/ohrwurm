let ctx: AudioContext | null = null

/** Ein gemeinsamer AudioContext. Muss aus einem Klick heraus geweckt werden (Autoplay-Regeln). */
export function getAudioContext(): AudioContext {
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}

/**
 * iOS: "playback" spielt auch bei aktivem Stummschalter über den Lautsprecher,
 * "play-and-record" braucht es während der Aufnahme.
 */
export function setAudioSession(type: 'playback' | 'play-and-record') {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  try {
    if (session) session.type = type
  } catch {
    /* nicht unterstützt */
  }
}

let current: { source: AudioBufferSourceNode; onEnd: () => void } | null = null

export function stopPlayback() {
  const playing = current
  current = null
  if (!playing) return
  playing.source.onended = null
  try {
    playing.source.stop()
  } catch {
    /* lief nie an */
  }
  playing.onEnd()
}

/** Spielt Samples ab. Es läuft immer nur eine Wiedergabe. `tap` bekommt das Signal zum Mitmessen. */
export function playSamples(samples: Float32Array, sampleRate: number, onEnd: () => void, tap?: AudioNode) {
  stopPlayback()
  setAudioSession('playback')
  const context = getAudioContext()
  const buffer = context.createBuffer(1, samples.length, sampleRate)
  buffer.getChannelData(0).set(samples)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(context.destination)
  if (tap) source.connect(tap)
  current = { source, onEnd }
  source.onended = () => {
    if (current?.source !== source) return
    current = null
    onEnd()
  }
  source.start()
}
