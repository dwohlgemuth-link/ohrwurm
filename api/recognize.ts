/**
 * Vercel-Funktion für POST /api/recognize. Eine Datei, keine Abhängigkeiten.
 *
 * Einrichten (später, am PC):
 *   1. ACRCloud-Projekt "Audio & Video Recognition" mit "Cover Song (humming) Identification" anlegen.
 *   2. In Vercel unter Settings > Environment Variables eintragen:
 *        ACR_HOST  ACR_ACCESS_KEY  ACR_ACCESS_SECRET
 *   3. Neu deployen. Die App schaltet dann von selbst auf die echte Erkennung um.
 *
 * Weitere Seiten, die diese Funktion nutzen dürfen: ALLOWED_ORIGIN (mit Komma getrennt).
 *
 * Für einen anderen Dienst nur `identify()` austauschen.
 */
import { createHmac } from 'node:crypto'

/** Die GitHub-Pages-Version der App */
const DEFAULT_ORIGIN = 'https://dwohlgemuth-link.github.io'
const MAX_BYTES = 2 * 1024 * 1024 // 15 s WAV sind rund 0,5 MB

interface Match {
  id: string | null
  title: string
  artist: string
  score: number
  year: number | null
  genre: string | null
  evidence: string[]
}

class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function sign(key: string, secret: string, timestamp: string): string {
  return createHmac('sha1', secret).update(['POST', '/v1/identify', key, 'audio', '1', timestamp].join('\n')).digest('base64')
}

/** Übersetzt die ACRCloud-Antwort: "humming" = Melodie-Treffer, "music" = Originalaufnahme. */
export function toMatches(result: any): Match[] {
  const code = result?.status?.code
  if (code === 1001) return [] // kein Treffer
  if (code !== 0) throw new HttpError(502, `ACRCloud: ${result?.status?.msg ?? 'unbekannte Antwort'}`)
  const map = (evidence: string) => (item: any): Match => {
    const raw = Number(item.score)
    return {
      id: item.acrid ?? null,
      title: item.title,
      artist: (item.artists ?? []).map((a: any) => a.name).join(', ') || 'Unbekannt',
      score: raw > 1 ? raw / 100 : raw, // humming liefert 0..1, music 0..100
      year: Number(item.release_date?.slice(0, 4)) || null,
      genre: item.genres?.map((g: any) => g.name).join(', ') || null,
      evidence: [evidence],
    }
  }
  return [
    ...(result.metadata?.music ?? []).map(map('Originalaufnahme erkannt')),
    ...(result.metadata?.humming ?? []).map(map('Melodie passt laut ACRCloud')),
  ]
}

async function identify(audio: Blob): Promise<Match[]> {
  const { ACR_HOST: host, ACR_ACCESS_KEY: key, ACR_ACCESS_SECRET: secret } = process.env
  if (!host || !key || !secret) throw new HttpError(503, 'Die ACRCloud-Zugangsdaten fehlen noch.')
  const timestamp = String(Math.floor(Date.now() / 1000))
  const form = new FormData()
  form.append('sample', audio, 'melodie.wav')
  form.append('sample_bytes', String(audio.size))
  form.append('access_key', key)
  form.append('data_type', 'audio')
  form.append('signature_version', '1')
  form.append('signature', sign(key, secret, timestamp))
  form.append('timestamp', timestamp)
  const res = await fetch(`https://${host}/v1/identify`, { method: 'POST', body: form, signal: AbortSignal.timeout(15_000) })
  if (!res.ok) throw new HttpError(502, `ACRCloud antwortet mit Status ${res.status}`)
  return toMatches(await res.json())
}

/** Eigene Seite oder eine in ALLOWED_ORIGIN eingetragene, z. B. https://name.github.io */
function isAllowed(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  if ((process.env.ALLOWED_ORIGIN || DEFAULT_ORIGIN).split(',').some((o) => o.trim() === origin)) return true
  try {
    return new URL(origin).host === request.headers.get('host')
  } catch {
    return false
  }
}

function reply(request: Request, body: unknown, status = 200): Response {
  const headers = new Headers({ vary: 'origin' })
  if (isAllowed(request)) headers.set('access-control-allow-origin', request.headers.get('origin')!)
  return Response.json(body, { status, headers })
}

export async function POST(request: Request): Promise<Response> {
  try {
    // Hält fremde Webseiten vom Kontingent fern, ist aber kein vollständiger Schutz:
    // Für eine öffentliche App zusätzlich Anfragen begrenzen.
    if (!isAllowed(request)) throw new HttpError(403, 'Aufruf von fremder Seite')
    if (Number(request.headers.get('content-length')) > MAX_BYTES) throw new HttpError(413, 'Aufnahme zu groß')
    const form = await request.formData().catch(() => null)
    const audio = form?.get('audio')
    if (!(audio instanceof Blob) || audio.size === 0) throw new HttpError(400, 'Feld "audio" fehlt')
    if (audio.size > MAX_BYTES) throw new HttpError(413, 'Aufnahme zu groß')
    return reply(request, { matches: await identify(audio) })
  } catch (err) {
    if (err instanceof HttpError) return reply(request, { error: err.message }, err.status)
    console.error(err)
    return reply(request, { error: 'Erkennungsdienst nicht erreichbar' }, 502)
  }
}
