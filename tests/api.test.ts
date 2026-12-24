import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseMatches } from '../src/services/adapters/httpAdapter'
import { POST, sign, toMatches } from '../api/recognize'
import { isInAppBrowser } from '../src/audio/micAccess'
import { resample } from '../src/audio/clip'

describe('API-Adapter', () => {
  it('übernimmt nur vollständige Treffer und sichere Links', () => {
    const r = parseMatches({ matches: [
      { id: '1', title: 'A', artist: 'B', score: 1.4, year: '1999', coverUrl: 'javascript:alert(1)' },
      { title: 'ohne Künstler', score: 0.5 }, null,
    ] })
    expect(r).toHaveLength(1)
    expect(r[0].melodyScore).toBe(1)
    expect(r[0].song).toMatchObject({ year: 1999, coverUrl: null, genre: null })
  })
  it('lehnt unerwartete Antworten ab', () => {
    expect(() => parseMatches({ hits: [] })).toThrow()
    expect(() => parseMatches(null)).toThrow()
  })
})

describe('ACRCloud-Übersetzung', () => {
  it('signiert nach Vorgabe', () => {
    const expected = createHmac('sha1', 's').update('POST\n/v1/identify\nk\naudio\n1\n123').digest('base64')
    expect(sign('k', 's', '123')).toBe(expected)
  })
  it('liest Summ-Treffer, leere Ergebnisse und Fehler', () => {
    const ok = { status: { code: 0 }, metadata: { humming: [{ acrid: 'x', title: 'T', artists: [{ name: 'A' }], score: '0.61' }] } }
    expect(toMatches(ok)[0]).toMatchObject({ title: 'T', artist: 'A', score: 0.61, year: null })
    expect(toMatches({ status: { code: 1001 } })).toEqual([])
    expect(() => toMatches({ status: { code: 3001, msg: 'Invalid Access Key' } })).toThrow('Invalid Access Key')
  })
})

describe('Vercel-Funktion', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
  const call = (origin: string, withAudio = true) => {
    const form = new FormData()
    if (withAudio) form.append('audio', new Blob([new Uint8Array(100)]), 'melodie.wav')
    return POST(new Request('https://app.example/api/recognize', { method: 'POST', body: form, headers: { origin, host: 'app.example' } }))
  }
  it('lehnt fremde Seiten, fehlendes Audio und fehlende Schlüssel verständlich ab', async () => {
    expect((await call('https://boese.example')).status).toBe(403)
    expect((await call('https://app.example', false)).status).toBe(400)
    expect((await call('https://app.example')).status).toBe(503)
  })
  it('lässt die eigene Pages-Seite ohne Einrichtung zu', async () => {
    expect((await call('https://dwohlgemuth-link.github.io')).status).toBe(503)
    expect((await call('https://name.github.io')).status).toBe(403)
  })
  it('lässt weitere Seiten nur zu, wenn sie eingetragen sind', async () => {
    vi.stubEnv('ALLOWED_ORIGIN', 'https://name.github.io')
    const res = await call('https://name.github.io')
    expect(res.status).toBe(503) // erlaubt, nur die Schlüssel fehlen
    expect(res.headers.get('access-control-allow-origin')).toBe('https://name.github.io')
    expect((await call('https://boese.example')).headers.get('access-control-allow-origin')).toBeNull()
  })
  it('schickt signiert an ACRCloud und gibt Treffer im Format der App zurück', async () => {
    vi.stubEnv('ACR_HOST', 'acr.example')
    vi.stubEnv('ACR_ACCESS_KEY', 'k')
    vi.stubEnv('ACR_ACCESS_SECRET', 's')
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const form = init.body as FormData
      expect(form.get('signature')).toBe(sign('k', 's', String(form.get('timestamp'))))
      return Response.json({ status: { code: 0 }, metadata: { humming: [{ acrid: 'x', title: 'T', artists: [{ name: 'A' }], score: 0.8 }] } })
    })
    vi.stubGlobal('fetch', fetchMock)
    const body = await (await call('https://app.example')).json()
    expect(fetchMock.mock.calls[0][0]).toBe('https://acr.example/v1/identify')
    expect(parseMatches(body)[0]).toMatchObject({ melodyScore: 0.8, song: { title: 'T' } })
  })
})

describe('Mobile Besonderheiten', () => {
  it('unterscheidet Safari von eingebauten Browsern', () => {
    const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
    expect(isInAppBrowser(`${ios} Version/18.5 Mobile/15E148 Safari/604.1`)).toBe(false)
    expect(isInAppBrowser(`${ios} Mobile/15E148`)).toBe(true)
    expect(isInAppBrowser(`${ios} Mobile/15E148 Instagram 390.0`)).toBe(true)
  })
  it('rechnet Stereo auch ohne OfflineAudioContext um', () => {
    const data = [new Float32Array(48000).fill(0.2), new Float32Array(48000).fill(0.6)]
    const out = resample({ numberOfChannels: 2, sampleRate: 48000, getChannelData: (c: number) => data[c] as Float32Array<ArrayBuffer> }, 1)
    expect(out.length).toBe(16000)
    expect(out[8000]).toBeCloseTo(0.4)
  })
})
