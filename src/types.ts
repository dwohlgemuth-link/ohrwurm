/** Gemeinsame Typen. Unbekannte Metadaten sind immer `null` bzw. leer, nie geraten. */

export type AudioSourceKind = 'mic' | 'upload' | 'demo'

export interface AudioClip {
  samples: Float32Array
  sampleRate: number
  source: AudioSourceKind
  label: string
}

/** Tonhöhe pro Zeitschritt als MIDI-Notenwert (60 = c'), `null` = kein klarer Ton. */
export interface PitchTrack {
  hop: number // Sekunden pro Schritt
  midi: (number | null)[]
}

export interface NoteEvent {
  midi: number
  start: number
  duration: number
}

export type HintMode = 'weight' | 'filter'

export interface Hints {
  genre: string
  artist: string
  decade: string
  language: string
  tempo: string
  mood: string
  lyrics: string
  mode: HintMode
  /** 0 = Hinweise zählen nicht, 1 = voller Einfluss */
  strength: number
}

export type HintField = 'genre' | 'artist' | 'decade' | 'language' | 'tempo' | 'mood' | 'lyrics'

export interface SongMeta {
  id: string
  title: string
  artist: string
  year: number | null
  genre: string | null
  language: string | null
  tempo: string | null
  moods: string[]
  lyrics: string | null
  coverUrl: string | null
  previewUrl: string | null
}

/** Eingesungene und hinterlegte Melodie, zeitlich aufeinander gelegt (gleiche Länge). */
export interface Alignment {
  query: number[]
  reference: number[]
  transpose: number
  tempoRatio: number
}

/** Roh-Treffer eines Providers, noch ohne Hinweis-Gewichtung. */
export interface Candidate {
  song: SongMeta
  /** 0..1, nur aus der Melodie bzw. dem externen Dienst */
  melodyScore: number
  evidence: string[]
  alignment: Alignment | null
  /** Notenschrift zum Vorspielen, nur im Demo-Katalog */
  notation: string | null
}

export interface HintCheck {
  field: HintField
  verdict: 'match' | 'partial' | 'miss' | 'unknown'
  text: string
}

export interface RankedResult extends Candidate {
  score: number
  /** Differenz zur reinen Melodie-Wertung, z. B. +0.12 */
  hintDelta: number
  hintChecks: HintCheck[]
  rank: number
  melodyRank: number
}

export interface HistoryEntry {
  id: string
  createdAt: number
  label: string
  source: AudioSourceKind
  providerId: string
  hints: Hints
  contour: (number | null)[]
  candidates: Candidate[]
  starred: boolean
}
