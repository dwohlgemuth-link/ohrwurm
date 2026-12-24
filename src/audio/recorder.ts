import { AppError } from '../errors'
import { getAudioContext, setAudioSession } from './context'

export interface Recording {
  stream: MediaStream
  /** Beendet die Aufnahme und liefert die Datei */
  finish(): Promise<ArrayBuffer>
  /** Das System hat das Mikrofon entzogen, z. B. durch einen Anruf */
  onInterrupted(handler: () => void): void
  /** Bricht ab und gibt das Mikrofon frei */
  cancel(): void
}

export async function openRecording(tap: AudioNode): Promise<Recording> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new AppError('mic_unsupported')
  setAudioSession('play-and-record')
  const stream = await navigator.mediaDevices.getUserMedia({
    // Rauschunterdrückung und Echofilter halten Pfeifen für Störgeräusche und löschen es
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
  })
  getAudioContext() // iOS pausiert den Ton während der Mikrofon-Abfrage
  const source = getAudioContext().createMediaStreamSource(stream)
  source.connect(tap)
  const release = () => {
    source.disconnect()
    stream.getTracks().forEach((t) => t.stop())
    setAudioSession('playback')
  }
  try {
    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    recorder.start()
    return {
      stream,
      finish: () =>
        new Promise((resolve, reject) => {
          const done = () => {
            release()
            new Blob(chunks, { type: recorder.mimeType }).arrayBuffer().then(resolve, reject)
          }
          if (recorder.state === 'inactive') return done()
          recorder.onstop = done
          recorder.stop()
        }),
      onInterrupted: (handler) => stream.getAudioTracks()[0]?.addEventListener('ended', handler),
      cancel() {
        if (recorder.state !== 'inactive') recorder.stop()
        release()
      },
    }
  } catch {
    release()
    throw new AppError('mic_unsupported')
  }
}
