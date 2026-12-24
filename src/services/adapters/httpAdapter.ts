import type { Candidate, SongMeta } from '../../types'
import type { RecognitionProvider } from '../recognitionService'
import { AppError } from '../../errors'
import { encodeWav } from '../../audio/clip'
import { segmentNotes } from '../../audio/melody'

/**
 * Vertrag mit dem Backend:
 *   POST {url}  multipart/form-data
 *     audio   WAV, 16 kHz, mono
 *     melody  JSON [{ midi, start, duration }]  (lokal erkannte Noten)
 *     hints   JSON { genre, artist, decade, language, tempo, mood, lyrics }
 *   200  { "matches": [{ "id", "title", "artist", "score": 0..1, "year"?, "genre"?, "language"?,
 *          "tempo"?, "moods"?, "coverUrl"?, "previewUrl"?, "evidence"?: string[] }] }
 *   Kein Treffer = 200 mit leerer Liste. Fehler = Status 4xx/5xx mit { "error": string }.
 */
const TIMEOUT_MS = 20_000

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const texts = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const httpsUrl = (v: unknown) => (typeof v === 'string' && v.startsWith('https://') ? v : null)

/** Fremde Daten nie ungeprüft übernehmen: unvollständige Einträge fallen heraus. */
export function parseMatches(body: unknown): Candidate[] {
  const matches = (body as { matches?: unknown } | null)?.matches
  if (!Array.isArray(matches)) throw new AppError('api_rejected', 'Antwort ohne "matches"')
  return matches.flatMap((raw: Record<string, unknown> | null, i): Candidate[] => {
    const title = text(raw?.title)
    const artist = text(raw?.artist)
    const score = Number(raw?.score)
    if (!raw || !title || !artist || !Number.isFinite(score)) return []
    const year = Number(raw.year)
    const song: SongMeta = {
      id: text(raw.id) ?? `api-${i}`,
      title,
      artist,
      year: Number.isInteger(year) && year > 1000 ? year : null,
      genre: text(raw.genre),
      language: text(raw.language),
      tempo: text(raw.tempo),
      moods: texts(raw.moods),
      lyrics: null,
      coverUrl: httpsUrl(raw.coverUrl),
      previewUrl: httpsUrl(raw.previewUrl),
    }
    const evidence = texts(raw.evidence)
    return [{
      song,
      melodyScore: Math.max(0, Math.min(1, score)),
      evidence: evidence.length ? evidence : ['Vom Erkennungsdienst gemeldet'],
      alignment: null,
      notation: null,
    }]
  })
}

export function createHttpAdapter({ url, label }: { url: string; label: string }): RecognitionProvider {
  return {
    id: 'api',
    label,
    description: 'Schickt deinen Ausschnitt an das eingerichtete Backend und zeigt dessen Treffer.',
    isDemo: false,
    async recognize({ clip, track, hints }, signal) {
      const { mode: _mode, strength: _strength, ...hintFields } = hints
      const form = new FormData()
      form.append('audio', encodeWav(clip.samples, clip.sampleRate), 'melodie.wav')
      form.append('melody', JSON.stringify(segmentNotes(track)))
      form.append('hints', JSON.stringify(hintFields))
      let response: Response
      try {
        response = await fetch(url, { method: 'POST', body: form, signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) })
      } catch (err) {
        if (signal.aborted) throw err
        throw new AppError('api_unreachable')
      }
      const body: unknown = await response.json().catch(() => null)
      if (!response.ok) {
        // Ohne JSON antwortet nicht unsere Funktion, sondern z. B. ein 404 des Servers
        if (body === null) throw new AppError('api_unreachable')
        throw new AppError('api_rejected', text((body as { error?: unknown }).error) ?? `Status ${response.status}`)
      }
      return parseMatches(body)
    },
  }
}
