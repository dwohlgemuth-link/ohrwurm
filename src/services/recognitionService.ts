import type { AudioClip, Candidate, Hints, PitchTrack } from '../types'
import { createHttpAdapter } from './adapters/httpAdapter'
import { demoAdapter } from './adapters/demoAdapter'

/**
 * Austauschbare Service-Schicht. Die Oberfläche kennt nur dieses Interface.
 * Ein neuer Dienst = ein neuer Adapter plus ein Eintrag in `providers`.
 */
export interface RecognitionInput {
  clip: AudioClip
  track: PitchTrack
  hints: Hints
}

export interface RecognitionProvider {
  id: string
  label: string
  description: string
  /** true, sobald Ergebnisse nicht aus einer echten Musikdatenbank stammen */
  isDemo: boolean
  recognize(input: RecognitionInput, signal: AbortSignal): Promise<Candidate[]>
}

const env = import.meta.env
const apiUrl: string | undefined = env.VITE_RECOGNITION_API_URL || undefined

export const providers: RecognitionProvider[] = [
  ...(apiUrl ? [createHttpAdapter({ url: apiUrl, label: env.VITE_RECOGNITION_API_LABEL || 'Eigenes Backend' })] : []),
  demoAdapter,
]

/** Ist eine API eingerichtet, wird sie genutzt. Sonst der Demo-Katalog. Nie ein stiller Wechsel. */
export const defaultProvider = providers[0]
export const demoProvider: RecognitionProvider = demoAdapter
export const hasRealProvider = providers.some((p) => !p.isDemo)
export const getProvider = (id: string) => providers.find((p) => p.id === id) ?? defaultProvider

/** Unterhalb dieser Wertung gilt ein Kandidat nicht als Treffer. */
export const MATCH_THRESHOLD = 0.55
export const CONFIDENT_THRESHOLD = 0.75
/** Kandidaten darunter werden gar nicht erst angezeigt */
export const CANDIDATE_FLOOR = 0.12
