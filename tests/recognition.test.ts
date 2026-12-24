import { describe, expect, it } from 'vitest'
import { DEMO_CLIPS, DEMO_SONGS, type DemoClip } from '../src/data/demoSongs'
import { renderMelody, renderNoise } from '../src/audio/synth'
import { midiToHz, trackPitch, yin } from '../src/audio/pitch'
import { assertUsable, findHighlight, trimClip } from '../src/audio/clip'
import { parseNotation } from '../src/audio/melody'
import { MATCH_THRESHOLD } from '../src/services/recognitionService'
import { demoAdapter } from '../src/services/adapters/demoAdapter'
import { EMPTY_HINTS, rankCandidates } from '../src/services/hintScoring'
import type { AudioClip, Candidate, Hints } from '../src/types'

const RATE = 16000
const toClip = (samples: Float32Array): AudioClip => ({ samples, sampleRate: RATE, source: 'demo', label: 'Test' })

async function recognize(samples: Float32Array, hints: Hints = EMPTY_HINTS) {
  const clip = toClip(samples)
  const track = await trackPitch(samples, RATE)
  assertUsable(clip, track)
  return rankCandidates(await demoAdapter.recognize({ clip, track, hints }, new AbortController().signal), hints)
}
const render = (c: DemoClip) =>
  c.voice === 'rauschen' ? renderNoise() : renderMelody(c.notation!, { ...c, voice: c.voice, noise: 0.015, maxSeconds: 11 })

describe('Tonhöhenerkennung', () => {
  it.each([45, 57, 69, 81, 93])('trifft MIDI %i auf 15 Cent genau', (midi) => {
    const buf = Float32Array.from({ length: 2048 }, (_, i) => Math.sin((2 * Math.PI * midiToHz(midi) * i) / RATE))
    expect(Math.abs(12 * Math.log2(yin(buf, 0, 1024, RATE)! / midiToHz(midi)))).toBeLessThan(0.15)
  })
})

describe('Melodie-Abgleich', () => {
  it('hat für jeden Song gültige Noten', () => {
    for (const s of DEMO_SONGS) expect(parseNotation(s.notation).length).toBeGreaterThan(9)
  })

  it.each(DEMO_CLIPS.filter((c) => DEMO_SONGS.some((s) => s.id === c.id)).map((c) => [c.id, c] as const))(
    'erkennt %s trotz anderer Tonart, Tempo und schiefer Töne',
    async (id, clip) => {
      const [best] = await recognize(render(clip))
      expect(best.song.id).toBe(id)
      expect(best.score).toBeGreaterThan(MATCH_THRESHOLD)
    },
  )

  it('meldet für eine erfundene Melodie keinen Treffer', async () => {
    const [best] = await recognize(render(DEMO_CLIPS.find((c) => c.id === 'erfunden')!))
    expect(best.score).toBeLessThan(MATCH_THRESHOLD)
  })

  it('findet eine Melodie zwischen Stille', async () => {
    const tune = renderMelody(DEMO_SONGS[0].notation, { voice: 'summen', bpm: 126, transpose: -12, maxSeconds: 9 })
    const samples = new Float32Array(20 * RATE)
    samples.set(tune, 7 * RATE)
    const { start, end } = findHighlight(await trackPitch(samples, RATE), 20)
    expect(start).toBeGreaterThan(6.8)
    expect(end).toBeLessThan(16.4)
    expect((await recognize(trimClip(toClip(samples), start, end).samples))[0].song.id).toBe('ode')
  })
})

describe('Fehler', () => {
  it('unterscheidet Rauschen, Stille, zu kurz und Einzelton', async () => {
    await expect(recognize(renderNoise())).rejects.toMatchObject({ code: 'noisy' })
    await expect(recognize(new Float32Array(4 * RATE))).rejects.toMatchObject({ code: 'too_quiet' })
    await expect(recognize(new Float32Array(RATE))).rejects.toMatchObject({ code: 'too_short' })
    await expect(recognize(renderMelody('A4/8', { voice: 'summen', bpm: 120 }))).rejects.toMatchObject({ code: 'no_melody' })
  })
})

describe('Hinweise', () => {
  const candidate = (id: string, melodyScore: number, genre: string | null, year: number | null): Candidate => ({
    song: { id, title: id, artist: 'Johann Strauss', year, genre, language: null, tempo: null, moods: [], lyrics: null, coverUrl: null, previewUrl: null },
    melodyScore, evidence: [], alignment: null, notation: null,
  })
  const list = [candidate('a', 0.7, 'Rock', 1985), candidate('b', 0.62, 'Jazz', 1955), candidate('c', 0.1, 'Jazz', 1950), candidate('d', 0.5, null, null)]

  it('heben passende Songs an, aber nie ohne Melodie', () => {
    const r = rankCandidates(list, { ...EMPTY_HINTS, genre: 'Jazz', decade: '1950' })
    expect(r.map((x) => x.song.id)).toEqual(['b', 'a', 'd', 'c'].sort((x, y) => r.find((k) => k.song.id === y)!.score - r.find((k) => k.song.id === x)!.score))
    expect(r[0].song.id).toBe('b')
    expect(r[0].melodyRank).toBe(2)
    expect(r.at(-1)!.song.id).toBe('c')
  })
  it('lassen Songs ohne Angaben unverändert, auch beim Filtern', () => {
    const r = rankCandidates(list, { ...EMPTY_HINTS, genre: 'Jazz', mode: 'filter' })
    expect(r.map((x) => x.song.id)).not.toContain('a')
    expect(r.find((x) => x.song.id === 'd')!.hintDelta).toBe(0)
  })
  it('verzeihen Tippfehler beim Künstler', () => {
    expect(rankCandidates(list, { ...EMPTY_HINTS, artist: 'Strauß' })[0].hintChecks[0].verdict).toBe('match')
    expect(rankCandidates(list, { ...EMPTY_HINTS, artist: 'Straus' })[0].hintChecks[0].verdict).toBe('match')
  })
})
